// R2.9 QA (#68): whose address and whose account. A confirm link works only for the account that asked, GitHub never joins the account another
// tab is signed in to, and an email never carries more than a real handle and a page's name.
// Its own server, database and stand-in for GitHub and Resend; one project.
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { brand } from "../src/lib/brand.ts";
import { authAdapter, close, profileOfUser, readProfile } from "../src/db/index.ts";
import { end, makePage } from "../src/db/testing.ts";
import { cookie, ownerGitHubId } from "./owner.ts";

const base = "http://localhost:3163", fakes = "http://127.0.0.1:3164", shared = process.env.DATABASE_URL!;
const own = Object.assign(new URL(shared), { pathname: "/porch_e2e_github_safe" }).href;
const env = { ...process.env, DATABASE_URL: own, PORCH_URL: base, PORCH_FAKES: fakes, HANDLE_HASH_KEY: "k".repeat(32), SUPPORT_EMAIL: "help@e2e.test",
  AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId };

let here = { id: 0, emails: [] as { email: string; primary: boolean; verified: boolean }[] }; // who is at GitHub's screen
const mails: { to: string[]; text: string }[] = [];
const standIn = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", fakes);
  const json = (body: unknown) => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(body));
  let text = "";
  for await (const chunk of req) text += chunk;
  if (url.pathname === "/emails") { mails.push(JSON.parse(text)); return json({ id: randomUUID() }); }
  if (url.pathname.endsWith("/authorize")) return res.writeHead(302, { location: `${url.searchParams.get("redirect_uri")}?${new URLSearchParams({ code: "c", state: url.searchParams.get("state") ?? "" })}` }).end();
  if (url.pathname.endsWith("/access_token")) return json({ access_token: "gho_e2e", token_type: "bearer", scope: "user:email" });
  json(url.pathname.endsWith("/emails") ? here.emails : { id: here.id, login: "hub", name: "Hub", email: null });
});

let server: ChildProcess | undefined;
const up = () => fetch(`${base}/me.jpg`, { headers: { connection: "close" } }).then((r) => r.ok, () => false);
async function start(PORCH_OPEN: string) {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3163"], { env: { ...env, PORCH_OPEN }, detached: true, stdio: "ignore" });
  await expect.poll(up, { timeout: 60_000 }).toBe(true);
}
async function stop() {
  if (server) try { process.kill(-server.pid!); } catch {}
  await expect.poll(up, { timeout: 15_000 }).toBe(false);
}
test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own ports and database");
  test.setTimeout(120_000);
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env, stdio: ["ignore", "ignore", "inherit"] });
  process.env.DATABASE_URL = own;
  await end(); await close();
  await makePage({ handle: "theo-park", name: "Theo Park", bio: "", time_zone: "UTC" });
  await new Promise<void>((ok) => standIn.listen(3164, "127.0.0.1", ok));
  await start("1");
});
test.afterAll(async () => {
  process.env.DATABASE_URL = shared;
  await end(); await close();
  standIn.closeAllConnections(); standIn.close();
  if (server) await stop();
});

const address = (who: string) => `${who}-${randomUUID().slice(0, 8)}@e2e.test`;
async function signInAs(context: BrowserContext, email: string | null = null) {
  const user = await authAdapter().createUser!({ id: randomUUID(), email: email as string, emailVerified: null });
  const sessionToken = randomUUID();
  await authAdapter().createSession!({ sessionToken, userId: user.id, expires: new Date(Date.now() + 86_400_000) });
  await context.addCookies([cookie(sessionToken)]);
  return user.id;
}
const sessionUser = async (context: BrowserContext) => {
  const token = (await context.cookies()).find((c) => c.name === "authjs.session-token")?.value;
  return token ? (await authAdapter().getSessionAndUser!(token))?.user : undefined;
};
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
// The newest email to an address, about a handle when two people ask with the same address.
const textTo = async (email: string, about = "") => {
  const mail = () => mails.findLast((m) => m.to.includes(email) && m.text.includes(about));
  await expect.poll(() => !!mail()).toBe(true);
  return mail()!.text;
};
const linkIn = (text: string) => text.match(/https?:\/\/\S+/)![0].replace(/\.$/, "");
// S7's email step, up to its emailed link.
async function asks(page: Page, email: string, handle: string) {
  await page.goto(`${base}/welcome`, { waitUntil: "networkidle" });
  await page.getByLabel("Your email").fill(email);
  await page.getByLabel(/^Your name on/).fill(handle);
  await page.getByLabel("What should we call you?").fill("Ada Asks");
  await page.getByRole("button", { name: "Make my page" }).click();
  await expect(heading(page)).toHaveText("Check your email");
  return linkIn(await textTo(email, `/${handle}:`));
}

test("a confirm link opened where its asker isn't signed in confirms nothing, so nobody's address goes to a stranger's account", async ({ page, context, browser }) => {
  const taker = await signInAs(context), email = address("victim");
  const link = await asks(page, email, "taker-page");
  const theirs = await browser.newContext(), victim = await theirs.newPage();
  for (const signedIn of [false, true]) {
    if (signedIn) await signInAs(theirs, address("else"));
    await victim.goto(link);
    await expect(heading(victim)).toHaveText("Confirm your email");
    await expect(victim).toHaveTitle("Confirm your email");
    await expect(victim.getByRole("button", { name: "Confirm" })).toHaveCount(0);
    await expect(victim.getByText("Didn’t ask for this? Close this page.")).toBeVisible();
  }
  // the asker's own button, posted from the other browser
  await page.goto(link);
  const fields = await page.locator("main form").evaluate((f: HTMLFormElement) => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v)])));
  await theirs.request.post(link, { multipart: fields, headers: { origin: base }, maxRedirects: 0 });
  expect((await authAdapter().getUser!(taker))!.email).toBeNull();
  expect(await profileOfUser(taker)).toBeUndefined();
  await page.getByRole("button", { name: "Confirm" }).click(); // and it still works for the asker
  await expect(page).toHaveURL(/\/admin/);
  expect((await authAdapter().getUser!(taker))!.email).toBe(email);
  await theirs.close();
});

test("GitHub pressed in a tab left on S4 opens GitHub's own account, never the one another tab signed in to", async ({ page, context }) => {
  await page.goto(`${base}/login`, { waitUntil: "networkidle" });
  const maya = await signInAs(context, address("maya"));
  here = { id: 900_001, emails: [{ email: address("bob"), primary: true, verified: true }] };
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(heading(page)).toHaveText("Pick your name");
  const bob = await authAdapter().getUserByAccount!({ provider: "github", providerAccountId: "900001" });
  expect(bob!.id).not.toBe(maya);
  expect((await sessionUser(context))!.id).toBe(bob!.id);
});

test("GitHub's answer is taken only as GitHub sends it, by GET: a POST, which would keep the session, gets nothing", async ({ context }) => {
  await signInAs(context, address("maya"));
  const res = await context.request.post(`${base}/api/auth/callback/github?code=c&state=s`, { headers: { origin: base }, maxRedirects: 0 });
  expect(res.status()).toBe(404);
});

test("an address GitHub lists but not as the verified primary, or spelled so that tidying changes it, is not used", async ({ page, context }) => {
  const email = address("second");
  for (const [id, emails] of [
    [900_002, [{ email: address("main"), primary: true, verified: false }, { email, primary: false, verified: true }]],
    [900_003, [{ email: email.replace("second", "ｓecond"), primary: true, verified: true }]],
  ] as const) {
    await context.clearCookies();
    here = { id, emails: [...emails] };
    await page.goto(`${base}/login`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Continue with GitHub" }).click();
    await expect(heading(page)).toHaveText("Pick your name");
    await expect(page.getByLabel("Your email")).toBeVisible();
    expect((await sessionUser(context))!.email).toBeNull();
  }
});

test("the sign-in form, given S7's own `next` by hand, emails no taken handle and no long text", async ({ page, context }) => {
  const send = async (next: string, email: string) => {
    await context.clearCookies();
    await page.goto(`${base}/login`, { waitUntil: "networkidle" });
    await signInAs(context);
    await page.locator("input[name=next]").first().evaluate((el: HTMLInputElement, v) => { el.value = v; }, next);
    await page.getByLabel("Your email").fill(email);
    await page.getByRole("button", { name: "Email me a link" }).click();
  };
  const taken = address("taken");
  await send("/welcome?handle=theo-park&name=Ada", taken);
  await expect(heading(page)).toHaveText("Pick your name");
  await expect(page.getByText("theo-park is taken. Try theo-park-1 or add a word.")).toBeVisible();
  expect(mails.filter((m) => m.to.includes(taken))).toEqual([]);
  const long = address("long");
  await send(`/welcome?handle=long-text&name=${"Click+here+".repeat(80)}`, long);
  await expect(heading(page)).toHaveText("Check your email");
  expect((await textTo(long)).length).toBeLessThan(1500);
  await send(`/admin/stats?x=${"a".repeat(5000)}`, long);
  await expect(heading(page)).toHaveText("Check your email");
  await expect.poll(() => mails.filter((m) => m.to.includes(long)).length).toBe(2);
  expect((await textTo(long)).length).toBeLessThan(1500);
});

test("each kind of link works only as its own kind, a link with no handle has expired, and one past its hour too", async ({ page, context }) => {
  const user = await signInAs(context), email = address("kinds");
  const link = new URL(await asks(page, email, "kinds-page"));
  const asSignIn = new URL(link);
  for (const field of ["user", "handle", "name"]) asSignIn.searchParams.delete(field);
  await page.goto(asSignIn.href);
  await expect(heading(page)).toHaveText("That link has expired");
  const noHandle = new URL(link);
  noHandle.searchParams.delete("handle");
  await page.goto(noHandle.href);
  await expect(heading(page)).toHaveText("That link has expired");
  await expect(page.locator("main")).not.toContainText("undefined");

  // its row again, a minute past its hour, through Auth.js's own read and write
  const identifier = `change:${user}:${email}`;
  const token = createHash("sha256").update(`${link.searchParams.get("token")}${env.AUTH_SECRET}change`).digest("hex");
  const row = await authAdapter().useVerificationToken!({ identifier, token });
  expect(row, "the link's row").toBeTruthy();
  await authAdapter().createVerificationToken!({ identifier, token, expires: new Date(Date.now() - 60_000) });
  await page.goto(link.href);
  await expect(heading(page)).toHaveText("That link has expired");
});

test("two accounts confirming one address at once: one gets it, the other is told, and nobody sees an error page", async ({ browser }) => {
  const email = address("both");
  const tabs = await Promise.all([1, 2].map(async (n) => {
    const context = await browser.newContext(), page = await context.newPage(), user = await signInAs(context);
    const link = await asks(page, email, `both-page-${n}`);
    await page.goto(link, { waitUntil: "networkidle" });
    return { context, page, user };
  }));
  await Promise.all(tabs.map(({ page }) => page.getByRole("button", { name: "Confirm" }).click()));
  for (const { page } of tabs) await expect.poll(async () => page.url().includes("/admin") || (await heading(page).textContent()) === "That link has expired").toBe(true);
  const got = await Promise.all(tabs.map(async ({ user }) => (await authAdapter().getUser!(user))!.email));
  expect(got.filter(Boolean)).toEqual([email]);
  await Promise.all(tabs.map(({ context }) => context.close()));
});

test("without a script, S7 says why the handle it was given can't be had", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await signInAs(context, address("plain"));
  const page = await context.newPage();
  await page.goto(`${base}/welcome?handle=theo-park`);
  await expect(page.getByText("theo-park is taken. Try theo-park-1 or add a word.")).toBeVisible();
  await context.close();
});

test("once sign-up is closed again, a confirm link confirms nothing", async ({ page, context }) => {
  test.setTimeout(90_000);
  const user = await signInAs(context);
  await page.goto(await asks(page, address("shut"), "shut-page"), { waitUntil: "networkidle" });
  await stop();
  await start("");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(heading(page)).toHaveText(`${brand.name} isn’t open yet`);
  expect((await authAdapter().getUser!(user))!.email).toBeNull();
  expect(await profileOfUser(user)).toBeUndefined();
});
