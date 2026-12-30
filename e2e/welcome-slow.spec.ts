// R2.8 QA (#67): S7 on a slow or broken connection, a taken name brought along, names nobody can see, and S7 once sign-up is closed again.
// Its own server and database; one project.
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { authAdapter, close, profileOfUser, readProfile } from "../src/db/index.ts";
import { end, makePage } from "../src/db/testing.ts";
import { cookie, ownerGitHubId } from "./owner.ts";

const base = "http://localhost:3144", shared = process.env.DATABASE_URL!;
const own = Object.assign(new URL(shared), { pathname: "/porch_e2e_welcome_slow" }).href;
const env = { ...process.env, DATABASE_URL: own, PORCH_URL: base, PORCH_FAKES: "http://127.0.0.1:3190", HANDLE_HASH_KEY: "k".repeat(32), SUPPORT_EMAIL: "help@e2e.test",
  AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId };
let server: ChildProcess | undefined;
const up = () => fetch(`${base}/me.jpg`, { headers: { connection: "close" } }).then((r) => r.ok, () => false);
async function start(PORCH_OPEN: string) {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3144"], { env: { ...env, PORCH_OPEN }, detached: true, stdio: "ignore" });
  await expect.poll(up, { timeout: 60_000 }).toBe(true);
}
async function stop() {
  if (server) try { process.kill(-server.pid!); } catch {}
  await expect.poll(up, { timeout: 15_000 }).toBe(false);
}
test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own port and database");
  test.setTimeout(120_000);
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env, stdio: ["ignore", "ignore", "inherit"] });
  process.env.DATABASE_URL = own;
  await end(); await close();
  await makePage({ handle: "theo-park", name: "Theo Park", bio: "", time_zone: "UTC" });
  await start("1");
});
test.afterAll(async () => {
  process.env.DATABASE_URL = shared;
  await end(); await close();
  if (server) await stop();
});

async function person(context: BrowserContext) {
  const user = await authAdapter().createUser!({ id: randomUUID(), email: `${randomUUID()}@e2e.test`, emailVerified: new Date() });
  const sessionToken = randomUUID();
  await authAdapter().createSession!({ sessionToken, userId: user.id, expires: new Date(Date.now() + 86_400_000) });
  await context.addCookies([cookie(sessionToken)]);
  return user.id;
}
const handle = (page: Page) => page.getByLabel(/^Your name on/), name = (page: Page) => page.getByLabel("What should we call you?");
const make = (page: Page) => page.getByRole("button", { name: "Make my page" });
async function open(page: Page, query = "") {
  await page.goto(`${base}/welcome${query}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pick your name");
}
// The live answer's requests, whichever way they are sent, but not the form's own submit.
const holdAnswers = (page: Page) => page.route((url) => url.pathname.startsWith("/welcome"), (route) => {
  const r = route.request();
  return r.resourceType() !== "fetch" || (r.postData() ?? "").includes("form-data") ? route.continue() : undefined; // never answered
});

test("an answer that never comes doesn't hold up the button", async ({ page, context }) => {
  const user = await person(context);
  await open(page);
  await holdAnswers(page);
  await handle(page).fill("never-mind");
  await name(page).fill("Nev Mind");
  await page.waitForTimeout(600); // past the pause before asking
  await make(page).click();
  await expect(page).toHaveURL(/\/admin/, { timeout: 5000 });
  expect(await profileOfUser(user)).toBeTruthy();
});

test("the answer about an earlier name goes as soon as the name changes", async ({ page, context }) => {
  await person(context);
  await open(page);
  await handle(page).fill("stale-free");
  await expect(page.getByText("stale-free is free")).toBeVisible();
  await holdAnswers(page);
  await handle(page).fill("theo-park");
  await expect(page.getByText("stale-free is free")).toHaveCount(0, { timeout: 250 });
});

test("a submit that can't get through keeps what was typed and says so; the next one works", async ({ page, context }) => {
  const user = await person(context);
  await open(page);
  await handle(page).fill("off-line");
  await name(page).fill("Olive Line");
  await expect(page.getByText("off-line is free")).toBeVisible();
  await context.setOffline(true);
  await make(page).click();
  await expect(page.getByRole("alert").filter({ hasText: "That didn’t save. Try again." })).toBeVisible();
  await expect(handle(page)).toHaveValue("off-line");
  await expect(name(page)).toHaveValue("Olive Line");
  // a second failure is a new alert, so a screen reader says it again
  await page.getByRole("alert").filter({ hasText: "That didn’t save" }).evaluate((el) => el.setAttribute("data-first", ""));
  await make(page).click();
  await expect(page.locator("[role=alert]:not([data-first])").filter({ hasText: "That didn’t save. Try again." })).toBeVisible();
  await context.setOffline(false);
  await make(page).click();
  await expect(page).toHaveURL(/\/admin/);
  expect(await readProfile((await profileOfUser(user))!)).toMatchObject({ handle: "off-line", name: "Olive Line" });
});

test("a taken name brought to S3 is on S7, with why it can't be had, and S3 doesn't promise it", async ({ page, context }) => {
  await page.goto(`${base}/signup?handle=Theo-Park`);
  await expect(page.locator("main")).not.toContainText("is next.");
  await expect(page.locator("input[name=next]").first()).toHaveValue("/welcome?handle=theo-park");
  await page.goto(`${base}/signup?handle=${encodeURIComponent("x&next=//evil.test")}`);
  await expect(page.locator("input[name=next]").first()).toHaveValue("/welcome");
  await person(context);
  await page.goto(`${base}/signup?handle=theo-park`);
  await expect(handle(page)).toHaveValue("theo-park");
  await expect(page.getByText("theo-park is taken. Try theo-park-1 or add a word.")).toBeVisible();
});

test("a name nobody can see is no name, and a long one is never cut in the middle of an emoji", async ({ page, context }) => {
  const user = await person(context);
  await open(page);
  await handle(page).fill("un-seen");
  await name(page).fill("\u200b\u202e \u200b");
  await make(page).click();
  await expect(page.getByText("Your page needs a name.")).toBeVisible();
  expect(await profileOfUser(user)).toBeUndefined();
  await name(page).evaluate((el: HTMLInputElement) => el.removeAttribute("maxlength"));
  await name(page).fill(`${"a".repeat(59)}🎨`);
  await make(page).click();
  await expect(page).toHaveURL(/\/admin/);
  expect((await readProfile((await profileOfUser(user))!)).name).toBe("a".repeat(59));
});

test("without a script the form says what is wrong, keeps what was typed, and makes the page", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const user = await person(context);
  const page = await context.newPage();
  await page.goto(`${base}/welcome`);
  await handle(page).fill("theo-park");
  await name(page).fill("Nora Script");
  await make(page).click();
  await expect(page.getByText("Someone just took theo-park. Try another.")).toBeVisible();
  await expect(handle(page)).toHaveValue("theo-park");
  await expect(name(page)).toHaveValue("Nora Script");
  await handle(page).fill("no-script");
  await make(page).click();
  await expect(page).toHaveURL(/\/admin/);
  expect(await readProfile((await profileOfUser(user))!)).toMatchObject({ handle: "no-script", name: "Nora Script" });
  await context.close();
});

test("the live answer is only for someone signed in", async ({ request, context }) => {
  const ask = `${base}/welcome/answer?handle=theo-park`;
  expect(await (await request.get(ask)).json()).toEqual({});
  await person(context);
  const res = await context.request.get(ask);
  expect(await res.json()).toEqual({ bad: "theo-park is taken. Try theo-park-1 or add a word." });
  expect(res.headers()["cache-control"]).toContain("no-store");
});

test("once sign-up is closed again: no S7, no answer, and a form left open makes no page", async ({ page, context }) => {
  test.setTimeout(90_000);
  const user = await person(context);
  await open(page);
  await handle(page).fill("too-late");
  await name(page).fill("Lee Late");
  await expect(page.getByText("too-late is free")).toBeVisible();
  await stop();
  await start("");
  await make(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/isn’t open yet$/);
  expect(await profileOfUser(user), "a page made while closed").toBeUndefined();
  expect(await (await context.request.get(`${base}/welcome/answer?handle=too-late`)).json()).toEqual({});
  await page.goto(`${base}/admin/stats`);
  await expect(page).toHaveURL((url) => url.pathname === "/login"); // not S7
});
