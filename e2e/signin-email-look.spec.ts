// R2.6 (#65): S3 to S6 in each state, shot at three widths in light and dark with axe, and the states signin-email.spec.ts doesn't reach.
// Its own servers, sign-up open; run on one project, which sets the sizes itself. The second server's email service is unreachable.
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { ownerGitHubId } from "./owner.ts";

const fakes = "http://127.0.0.1:3190";
const base = "http://localhost:3123", mailDown = "http://localhost:3124";
const servers: ChildProcess[] = [];

async function serve(at: string, database: string, mail: string, more: Record<string, string> = {}) {
  const { port } = new URL(at);
  const env = { ...process.env, DATABASE_URL: Object.assign(new URL(process.env.DATABASE_URL!), { pathname: `/${database}` }).href, PORCH_URL: at, PORCH_FAKES: mail, PORCH_OPEN: "1",
    AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId, ...more };
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env, stdio: ["ignore", "ignore", "inherit"] });
  servers.push(spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], { env, detached: true, stdio: "ignore" }));
  await expect.poll(() => fetch(`${at}/me.jpg`).then((r) => r.ok, () => false), { timeout: 60_000 }).toBe(true);
}

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own ports and databases, and sets the sizes itself");
  test.setTimeout(150_000);
  await serve(base, "porch_e2e_look", fakes);
  await serve(mailDown, "porch_e2e_maildown", "http://127.0.0.1:1", { VERCEL: "1" }); // as on Vercel, so the limiter reads the network from its header
});
test.afterAll(() => { for (const s of servers) try { process.kill(-s.pid!); } catch {} });

async function shoot(page: Page, name: string) {
  for (const [size, width, height] of [["phone", 390, 844], ["tablet", 768, 1024], ["desktop", 1440, 900]] as const)
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(300); // the buttons' colour transition
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${size} scrolls sideways`).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), `${name} ${size} ${colorScheme}`).toEqual([]);
      await page.screenshot({ path: `e2e/shots/${name}-${size}-${colorScheme}.png`, fullPage: true });
    }
}
const press = async (page: Page, email: string) => {
  await page.getByLabel("Your email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
};
const mailTo = async (email: string) => ((await (await fetch(`${fakes}/_sent?path=/emails`)).json()) as { body: { to: string[]; subject: string; text: string } }[]).map((s) => s.body).filter((b) => b.to.includes(email));

test("S3 and S4: their words, and a bad address is told so and kept", async ({ page }) => {
  await page.goto(`${base}/signup`);
  await expect(page.locator("main")).toContainText("By continuing you agree to the terms. Here’s our privacy page.");
  await shoot(page, "signup");
  await page.getByRole("link", { name: "Have a page already? Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await expect(page.getByRole("link", { name: "New here? Make a page" })).toBeVisible();
  await shoot(page, "login-open");
  await press(page, "maya@nowhere");
  await expect(page.getByText("That doesn’t look like an email address.")).toBeVisible();
  await expect(page.getByLabel("Your email")).toHaveValue("maya@nowhere");
  await expect(page.getByLabel("Your email")).toHaveAttribute("aria-invalid", "true");
  await shoot(page, "login-bad-address");
});

test("S4 says why a sign-in failed", async ({ page }) => {
  for (const [code, words] of [["Verification", "That link has expired. Ask for a new one."], ["OAuthCallbackError", "Sign-in didn’t finish. Try again."],
    ["OAuthAccountNotLinked", "Sign in with an email link instead."]]) {
    await page.goto(`${base}/login?error=${code}`);
    await expect(page.locator("main .err")).toContainText(words);
  }
});

test("S5 and S6: E1's words, the wait before sending again, and a used link", async ({ page }) => {
  const email = `look-${Date.now()}@a-rather-long-domain-name-for-a-phone.test`;
  await page.clock.install();
  await page.goto(`${base}/login`);
  await press(page, email);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  await expect(page.getByText(/^Send it again in \d+s$/)).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
  await shoot(page, "login-sent");
  await page.clock.runFor(61_000);
  await page.getByRole("button", { name: "Send it again" }).click();
  await expect(page.getByText("Sent again.")).toBeVisible();
  await expect(page.getByText(/^Send it again in \d+s$/)).toBeVisible();

  const mails = await mailTo(email);
  expect(mails).toHaveLength(2);
  expect(mails[0].subject).toBe("Sign in to Outro");
  expect(mails[0].text).toMatch(/^Open this to sign in: http:\/\/localhost:3123\/login\/confirm\?\S+\. It works for one hour, once\. Didn't ask\? Ignore this; nobody gets in without it\.\n\nOutro/);
  const link = mails[0].text.match(/http\S+/)![0].replace(/\.$/, "");
  await page.goto(link);
  await expect(page.getByText(`as ${email}`)).toBeVisible();
  await shoot(page, "login-confirm");
  await page.goto(link.replace(/token=./, "token=!"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That link has expired"); // altered
  await page.goto(link);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect.poll(async () => (await page.context().cookies()).some((c) => c.name === "authjs.session-token")).toBe(true);
  await page.goto(link);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That link has expired"); // used
  await shoot(page, "login-expired");
  await page.getByRole("button", { name: "Email me a new link" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  expect(await mailTo(email)).toHaveLength(3);
});

test("S5 opened with no address goes to S4", async ({ page }) => {
  await page.goto(`${base}/login/sent`);
  await expect(page).toHaveURL(`${base}/login`);
});

test("the 6th link in an hour to one address isn't sent, and says so", async ({ page }) => {
  const email = `often-${Date.now()}@e2e.test`;
  for (let i = 0; i < 5; i++) {
    await page.goto(`${base}/login`);
    await press(page, email);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  }
  await page.goto(`${base}/login`);
  await press(page, ` ${email.toUpperCase()}`);
  await expect(page.getByText("Too many tries. Wait an hour, then try again.")).toBeVisible();
  expect(await mailTo(email)).toHaveLength(5);
  await shoot(page, "login-too-many");
});

test("Auth.js's own address for sending a link is shut: it would skip the limit", async ({ request }) => {
  const { csrfToken } = await (await request.get(`${base}/api/auth/csrf`)).json();
  const res = await request.post(`${base}/api/auth/signin/email`, { form: { csrfToken, email: "direct@e2e.test" }, maxRedirects: 0 });
  expect(res.status()).toBe(404);
  expect(await mailTo("direct@e2e.test")).toHaveLength(0);
});

test("the email service down: the form says so and keeps the address", async ({ page }) => {
  await page.goto(`${mailDown}/signup`);
  await press(page, "maya@e2e.test");
  await expect(page.getByText("We couldn’t send the email. Try again in a minute.")).toBeVisible();
  await expect(page.getByLabel("Your email")).toHaveValue("maya@e2e.test");
  await shoot(page, "signup-mail-down");
});

// R2.6 QA (#65)
const linkFor = async (page: Page, email: string) => {
  await page.goto(`${base}/login`);
  await press(page, email);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  return (await mailTo(email)).at(-1)!.text.match(/http\S+/)![0].replace(/\.$/, "");
};
const signedInAs = async (page: Page) => (await page.context().cookies()).some((c) => c.name === "authjs.session-token");

test("S6: a second press while the first is on its way doesn't lose the sign-in", async ({ page }) => {
  await page.goto(await linkFor(page, `twice-${Date.now()}@e2e.test`));
  let uses = 0;
  await page.route(/\/api\/auth\/callback\/email/, async (route) => {
    uses++;
    const response = await route.fetch({ maxRedirects: 0 });
    await new Promise((done) => setTimeout(done, 700)); // a slow answer
    await route.fulfill({ response }).catch(() => {}); // the browser may have given this one up
  });
  // pressed from inside the page: Playwright's own click waits for the first press's answer
  await page.getByRole("button", { name: "Sign in", exact: true }).evaluate((b: HTMLButtonElement) => { b.click(); setTimeout(() => b.click(), 250); });
  await page.waitForURL((url) => url.pathname !== "/login/confirm");
  expect(await signedInAs(page)).toBe(true);
  expect(uses).toBe(1);
});

test("S6: a press the browser gave up on doesn't leave a dead button", async ({ page }) => {
  await page.goto(await linkFor(page, `stopped-${Date.now()}@e2e.test`));
  const uses = /\/api\/auth\/callback\/email/;
  await page.route(uses, () => {}); // never answered
  const button = page.getByRole("button", { name: "Sign in", exact: true });
  await button.evaluate((b: HTMLButtonElement) => { b.click(); setTimeout(() => stop(), 300); });
  await page.waitForTimeout(5500);
  await page.unroute(uses);
  await button.evaluate((b: HTMLButtonElement) => b.click());
  await expect.poll(() => signedInAs(page)).toBe(true);
});

test("S6: only its own button uses a link: another site's link or form signs nobody in", async ({ page, request }) => {
  const email = `crafted-${Date.now()}@e2e.test`;
  const link = new URL(await linkFor(page, email));
  const use = `${base}/api/auth/callback/email?${new URLSearchParams({ token: link.searchParams.get("token")!, email, callbackUrl: "/admin/stats" })}`;
  const opened = await request.get(use, { maxRedirects: 0 });
  expect(opened.headers()["set-cookie"] ?? "").not.toContain("session-token");
  expect(new URL(opened.headers().location, base).pathname).toBe("/login/confirm");
  const form = { token: link.searchParams.get("token")!, email, next: "/admin/stats" };
  for (const headers of [{ origin: "https://evil.test", "sec-fetch-site": "cross-site" }, { origin: "https://evil.test" }, { origin: "null" }, {}] as Record<string, string>[]) {
    const sent = await request.post(use, { form, headers, maxRedirects: 0 });
    expect(sent.headers()["set-cookie"] ?? "", JSON.stringify(headers)).not.toContain("session-token");
  }
  await page.goto(link.href);
  await page.getByRole("button", { name: "Sign in", exact: true }).click(); // and the link still works
  await expect.poll(() => signedInAs(page)).toBe(true);
});

test("S6 works with JavaScript off", async ({ page, browser }) => {
  const link = await linkFor(page, `plain-${Date.now()}@e2e.test`);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto(link);
  await plain.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect.poll(() => signedInAs(plain)).toBe(true);
  await context.close();
});

test("S5: after sending again, the keyboard is still where it was, not at the top of the page", async ({ page }) => {
  await page.clock.install();
  await linkFor(page, `keys-${Date.now()}@e2e.test`);
  await page.clock.runFor(61_000);
  await page.getByRole("button", { name: "Send it again" }).press("Enter");
  await expect(page.getByText("Sent again.")).toBeFocused();
});

test("S5: told there were too many tries, the keyboard is still on the button", async ({ page }) => {
  await page.clock.install();
  await linkFor(page, `keys-often-${Date.now()}@e2e.test`);
  const again = page.getByRole("button", { name: "Send it again" });
  for (let i = 0; i < 4; i++) {
    await page.clock.runFor(61_000);
    await again.press("Enter");
    await expect(page.getByText("Sent again.")).toBeFocused();
  }
  await page.clock.runFor(61_000);
  await again.press("Enter");
  await expect(page.getByText("Too many tries. Wait an hour, then try again.")).toBeVisible();
  await expect(again).toBeFocused();
});

test("the 21st address in an hour from one network is told to wait", async ({ page }) => {
  await page.route(`${mailDown}/**`, (route) => route.continue({ headers: { ...route.request().headers(), "x-vercel-forwarded-for": "192.0.2.77" } }));
  await page.goto(`${mailDown}/login`);
  for (let i = 1; i <= 21; i++) {
    const answer = page.waitForResponse((r) => r.request().method() === "POST");
    await press(page, `n${i}@e2e.test`);
    await answer;
    await expect(page.getByRole("button", { name: "Email me a link" })).toBeVisible(); // not "Sending" any more
    await expect(page.getByText(i <= 20 ? "We couldn’t send the email." : "Too many tries. Wait an hour, then try again.")).toBeVisible();
    await expect(page.getByLabel("Your email")).toHaveValue(`n${i}@e2e.test`);
  }
});
