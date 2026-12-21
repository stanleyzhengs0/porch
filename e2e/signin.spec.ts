// #21: /login, its errors, the stats page's own session check, and signing out. GitHub's side of the round trip is
// src/lib/signin.test.ts's; here GitHub is never reached (its authorize URL is answered by the test).
import { test, expect } from "@playwright/test";
import { authAdapter, close } from "../src/db/index.ts";
import { cookie, ownerSession } from "./owner.ts";

test.afterAll(close);
const at = (location: string) => new URL(location, "http://localhost:3100");

test("/login: Sign in, one Continue with GitHub button, noindex", async ({ page }, info) => {
  await page.goto("/login");
  await expect(page).toHaveTitle("Sign in");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await expect(page.getByRole("button")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(900); // the entrance settles
  await page.screenshot({ path: `e2e/shots/login-${info.project.name}.png`, fullPage: true });
});

test("Continue with GitHub goes to GitHub's authorize page with this app's id and callback, keeping next", async ({ page }) => {
  let authorize: URL | undefined;
  await page.context().route(/^https:\/\/github\.com\//, (r) => { authorize = new URL(r.request().url()); return r.fulfill({ body: "github" }); });
  await page.goto("/login?next=/admin/stats?days=30");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect.poll(() => authorize?.pathname).toBe("/login/oauth/authorize");
  expect(authorize!.searchParams.get("client_id")).toBe("e2e-client");
  expect(authorize!.searchParams.get("redirect_uri")).toBe("http://localhost:3100/api/auth/callback/github");
  const back = (await page.context().cookies("http://localhost:3100")).find((c) => c.name === "authjs.callback-url");
  expect(decodeURIComponent(back!.value)).toBe("http://localhost:3100/admin/stats?days=30");
});

test("a wrong account is told so", async ({ page }, info) => {
  await page.goto("/login?error=AccessDenied");
  await expect(page.getByText(/^That GitHub account can[’']t sign in here\.$/)).toBeVisible();
  await expect(page.getByText(/didn[’']t finish/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible(); // another try, as another account
  await page.waitForTimeout(900);
  await page.screenshot({ path: `e2e/shots/login-denied-${info.project.name}.png`, fullPage: true });
});

test("a declined or failed sign-in, or any other code, says try again", async ({ page }) => {
  for (const error of ["OAuthCallbackError", "Configuration", "Verification", "nonsense"]) {
    await page.goto(`/login?error=${error}`);
    await expect(page.getByText(/^Sign-in didn[’']t finish\. Try again\.$/), error).toBeVisible();
    await expect(page.getByText(/can[’']t sign in here/), error).toHaveCount(0);
  }
});

// The proxy lets any session cookie through; the page itself asks the database, so a forged one still gets nothing.
test("a session cookie the database doesn't know gets /login from the page itself, with nothing of the page", async ({ request }) => {
  for (const path of ["/admin/stats", "/admin/stats?days=30"]) {
    const res = await request.get(path, { headers: { cookie: "authjs.session-token=forged" }, maxRedirects: 0 });
    expect(res.status(), path).toBe(307);
    expect(at(res.headers().location).pathname + at(res.headers().location).search, path).toBe("/login?next=/admin/stats");
    const body = await res.text();
    for (const word of ["Views", "Clicks", "YouTube", "Where they came from"]) expect(body, path).not.toContain(word);
  }
});

// QA's probe (#21 round 1): a real session row, but its user holds another GitHub account; owner() refuses it.
test("a session for any GitHub account but the owner's gets /login, with nothing of the page", async ({ request }) => {
  const token = await ownerSession(undefined, "7");
  const res = await request.get("/admin/stats", { headers: { cookie: `authjs.session-token=${token}` }, maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(at(res.headers().location).pathname).toBe("/login");
  for (const word of ["Views", "Clicks", "YouTube", "Where they came from"]) expect(await res.text()).not.toContain(word);
});

test("signed in, stats shows a Sign out button; signing out ends the session in the database", async ({ page, context }, info) => {
  const token = await ownerSession(); // its own, so the run's shared one lives on
  await context.addCookies([cookie(token)]);
  await page.goto("/admin/stats");
  await expect(page.getByRole("heading", { name: "Stats", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Links" })).toBeVisible();
  const out = page.getByRole("button", { name: "Sign out" });
  await expect(out).toBeVisible();
  await page.screenshot({ path: `e2e/shots/admin-stats-signed-in-${info.project.name}.png`, fullPage: true });

  await out.click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await authAdapter().getSessionAndUser!(token)).toBeNull();
  await page.goto("/admin/stats");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fstats$/);
  await context.addCookies([cookie(token)]); // the old cookie, kept by hand, opens nothing: the row is gone
  await page.goto("/admin/stats");
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByRole("heading", { name: "Stats" })).toHaveCount(0);
});
