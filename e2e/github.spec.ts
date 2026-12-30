// R2.9 (#68): sign in with GitHub, the whole round trip, and S7's email step for an account without a confirmed address.
// A server with sign-up open and a database of its own; one project, which sets the sizes itself: --project=desktop-light.
// PORCH_FAKES points at a stand-in of this file's own, so each test says who GitHub's account is. It plays what docs/app/local-proof.md
// describes: Auth.js's GitHub provider with its enterprise.baseUrl at PORCH_FAKES (/login/oauth/authorize, /login/oauth/access_token,
// /api/v3/user, /api/v3/user/emails), and Resend's /emails.
import { test, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { brand } from "../src/lib/brand.ts";
import { authAdapter, close, profileByHandle, profileOfUser, readProfile } from "../src/db/index.ts";
import { end, makePage } from "../src/db/testing.ts";
import { ownerGitHubId } from "./owner.ts";

const base = "http://localhost:3161", fakes = "http://127.0.0.1:3162";
const shared = process.env.DATABASE_URL!;
const own = Object.assign(new URL(shared), { pathname: "/porch_e2e_github" }).href;
const env = { ...process.env, DATABASE_URL: own, PORCH_URL: base, PORCH_FAKES: fakes, PORCH_OPEN: "1", HANDLE_HASH_KEY: "k".repeat(32), SUPPORT_EMAIL: "help@e2e.test",
  AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId };

// A GitHub account: `email` is its public one (null: hidden), `emails` what /user/emails lists.
type Hubber = { id: number; login: string; name: string | null; email: string | null; emails: { email: string; primary: boolean; verified: boolean }[] };
let here: Hubber | "declines"; // who is at GitHub's screen now
const codes = new Map<string, Hubber>(), tokens = new Map<string, Hubber>();
const mails: { to: string[]; subject: string; text: string }[] = [];
const github = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", fakes);
  const json = (status: number, body: unknown) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
  let text = "";
  for await (const chunk of req) text += chunk;
  if (url.pathname === "/emails") { mails.push(JSON.parse(text)); return json(200, { id: randomUUID() }); }
  if (url.pathname.endsWith("/login/oauth/authorize")) {
    const back = new URL(url.searchParams.get("redirect_uri") ?? `${base}/api/auth/callback/github`);
    const state = url.searchParams.get("state");
    if (state) back.searchParams.set("state", state);
    if (here === "declines") back.searchParams.set("error", "access_denied");
    else { const code = randomUUID(); codes.set(code, here); back.searchParams.set("code", code); }
    return res.writeHead(302, { location: back.href }).end();
  }
  if (url.pathname.endsWith("/login/oauth/access_token")) {
    const code = new URLSearchParams(text).get("code") ?? "", who = codes.get(code);
    codes.delete(code); // GitHub takes a code once
    if (!who) return json(200, { error: "bad_verification_code" });
    const token = `gho_${randomUUID()}`;
    tokens.set(token, who);
    return json(200, { access_token: token, token_type: "bearer", scope: "read:user,user:email" });
  }
  const who = tokens.get((req.headers.authorization ?? "").replace(/^(Bearer|token) /i, ""));
  if (url.pathname.endsWith("/user/emails")) return who ? json(200, who.emails.map((e) => ({ ...e, visibility: null }))) : json(401, {});
  if (url.pathname.endsWith("/user")) return who ? json(200, { id: who.id, login: who.login, name: who.name, email: who.email, avatar_url: null }) : json(401, {});
  json(404, {});
});

let server: ChildProcess | undefined;
const answers = () => fetch(`${base}/me.jpg`, { headers: { connection: "close" } }).then((r) => r.ok, () => false);
test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own ports and database, and sets the sizes itself");
  test.setTimeout(120_000);
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env, stdio: ["ignore", "ignore", "inherit"] });
  process.env.DATABASE_URL = own; // this file's reads and writes too
  await end();
  await close();
  await new Promise<void>((up, no) => github.once("error", no).listen(Number(new URL(fakes).port), "127.0.0.1", up));
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", new URL(base).port], { env, detached: true, stdio: "ignore" });
  await expect.poll(answers, { timeout: 60_000 }).toBe(true);
});
test.afterAll(async () => {
  process.env.DATABASE_URL = shared; // the worker's next file reads the run's own database
  await end();
  await close();
  github.closeAllConnections();
  if (github.listening) await new Promise((done) => github.close(done));
  if (!server) return;
  try { process.kill(-server.pid!); } catch {} // already gone
  await expect.poll(answers, { timeout: 15_000 }).toBe(false); // a failed test starts a new worker, which needs the port back
});

// Nothing here may reach the real GitHub.
const stayHome = (context: BrowserContext) => context.route((url) => ![new URL(base).host, new URL(fakes).host].includes(url.host), (r) => r.abort());
test.beforeEach(({ context }) => stayHome(context));
async function another(browser: Browser, options = {}) {
  const context = await browser.newContext(options);
  await stayHome(context);
  return context;
}

let lastId = 700_000;
const hubber = (login: string, more: Partial<Hubber> = {}): Hubber => ({ id: ++lastId, login, name: null, email: null, emails: [], ...more });
const listed = (email: string, verified: boolean) => [{ email, primary: true, verified }];
const address = (who: string) => `${who}-${randomUUID().slice(0, 8)}@e2e.test`;
// "'" in the spec is typed ' or ’
const words = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("'", "['’]")}$`);
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const handleField = (page: Page) => page.getByLabel(/^Your name on/);
const nameField = (page: Page) => page.getByLabel("What should we call you?");
const emailField = (page: Page) => page.getByLabel("Your email");
const make = (page: Page) => page.getByRole("button", { name: "Make my page" });
const sessionOf = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === "authjs.session-token")?.value;
const holder = (who: Hubber) => authAdapter().getUserByAccount!({ provider: "github", providerAccountId: String(who.id) });
const pageOf = async (who: Hubber) => profileOfUser((await holder(who))!.id);
const made = (page: Page) => expect(page).toHaveURL((url) => /^\/admin(\/|$)/.test(url.pathname)); // S8, or the stats until it lands (R2.11)

// S3's or S4's button, through GitHub and back.
async function byGitHub(page: Page, who: Hubber | "declines", from = "/signup") {
  here = who;
  await page.goto(base + from, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
}
async function onS7(page: Page) {
  await expect(page).toHaveURL((url) => url.pathname === "/welcome");
  await expect(heading(page)).toHaveText("Pick your name");
  await page.waitForLoadState("networkidle"); // its script is ready, so nothing typed is lost
}
async function onEmailStep(page: Page) {
  await onS7(page);
  await expect(emailField(page)).toBeVisible();
}
async function onS5(page: Page, email: string) {
  await expect(page).toHaveURL((url) => url.pathname === "/login/sent");
  await expect(heading(page)).toHaveText("Check your email");
  await expect(page.getByText(`We sent a link to ${email}. It works for one hour.`, { exact: true })).toBeVisible();
}
async function mailTo(email: string) {
  const inbox = () => mails.filter((m) => m.to.includes(email));
  await expect.poll(() => inbox().length, { message: `an email to ${email}` }).toBe(1);
  return inbox()[0];
}
const linkIn = (text: string) => text.match(/https?:\/\/\S+/)![0].replace(/\.$/, "");
// Opens an emailed link and presses its screen's button (S6).
async function pressLink(page: Page, link: string) {
  await page.goto(link, { waitUntil: "networkidle" });
  await page.locator("main").getByRole("button").first().click();
}
async function fillS7(page: Page, email: string, handle: string, name: string) {
  await emailField(page).fill(email);
  await handleField(page).fill(handle);
  await nameField(page).fill(name);
  await make(page).click();
}
// After the link: the page is there, or S7 is, past its email step, with the button to press.
async function finish(page: Page, handle: string, name: string) {
  await expect(page).toHaveURL((url) => /^\/(admin|welcome)(\/|$)/.test(url.pathname));
  await page.waitForLoadState("networkidle");
  if (new URL(page.url()).pathname !== "/welcome") return;
  await expect(emailField(page)).toHaveCount(0);
  await handleField(page).fill(handle);
  await nameField(page).fill(name);
  await make(page).click();
  await made(page);
}

async function shoot(page: Page, name: string) {
  for (const [size, width, height] of [["phone", 390, 844], ["tablet", 768, 1024], ["desktop", 1440, 900]] as const)
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.waitForTimeout(300); // the colour transitions
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${size} scrolls sideways`).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), `${name} ${size} ${colorScheme}`).toEqual([]);
      await page.screenshot({ path: `e2e/shots/${name}-${size}-${colorScheme}.png`, fullPage: true });
    }
}

test("ACC-3: a new GitHub account lands on S7 from S3 and makes its page; back from S4 it lands on S8, with no token kept", async ({ page, context }) => {
  test.setTimeout(60_000);
  const email = address("gil");
  const gil = hubber("gil", { name: "Gil Hubber", emails: listed(email, true) }); // no public email, a verified one in the list
  await byGitHub(page, gil);
  await onS7(page);
  await expect(nameField(page)).toHaveValue("Gil Hubber");
  await expect(emailField(page), "asked for an address GitHub had verified").toHaveCount(0);
  const user = (await holder(gil))!;
  expect(user.email).toBe(email);
  await handleField(page).fill("gil-pots");
  await make(page).click();
  await made(page);
  expect(await readProfile((await profileOfUser(user.id))!)).toMatchObject({ handle: "gil-pots", name: "Gil Hubber" });

  await context.clearCookies();
  await byGitHub(page, gil, "/login");
  await made(page);
  expect((await authAdapter().getSessionAndUser!((await sessionOf(context))!))!.user.id).toBe(user.id);
  const account = await authAdapter().getAccount!(String(gil.id), "github");
  expect(account).toMatchObject({ userId: user.id, provider: "github", access_token: null, refresh_token: null, id_token: null });
  expect(JSON.stringify([account, await holder(gil)]), "GitHub's token is kept").not.toContain("gho_");
});

test("ACC-3: a new GitHub account that starts on S4 lands on S7 too, and so does one that left S7 without a page", async ({ page, context }) => {
  const nia = hubber("nia", { name: "Nia New", emails: listed(address("nia"), true) });
  await byGitHub(page, nia, "/login");
  await onS7(page);
  const { id } = (await holder(nia))!;
  await context.clearCookies();
  await byGitHub(page, nia, "/login");
  await onS7(page);
  expect((await holder(nia))!.id).toBe(id);
});

test("ACC-3: a name brought to S3 is on S7 after GitHub", async ({ page }) => {
  await byGitHub(page, hubber("wil", { emails: listed(address("wil"), true) }), "/signup?handle=wil-and-fern");
  await onS7(page);
  await expect(handleField(page)).toHaveValue("wil-and-fern");
});

test("ACC-3: GitHub's name is cleaned on S7 as a typed one is", async ({ page }) => {
  await byGitHub(page, hubber("long", { name: `\u0007 ${"g".repeat(59)}🎨 and more`, emails: listed(address("long"), true) }));
  await onS7(page);
  await expect(nameField(page)).toHaveValue("g".repeat(59)); // no control character, 60 at most, never half an emoji
});

test("ACC-3: a name typed over GitHub's is still there when the handle is refused, with a script and without", async ({ page, context, browser }) => {
  await makePage({ handle: "theo-park", name: "Theo Park", bio: "", time_zone: "UTC" });
  await byGitHub(page, hubber("tess", { name: "Tess Hub", emails: listed(address("tess"), true) }));
  await onS7(page);
  const plain = await another(browser, { javaScriptEnabled: false });
  await plain.addCookies(await context.cookies());
  const noScript = await plain.newPage();
  await noScript.goto(`${base}/welcome`);
  for (const tab of [page, noScript]) {
    await expect(nameField(tab)).toHaveValue("Tess Hub");
    await handleField(tab).fill("theo-park");
    await nameField(tab).fill("Tess Typed");
    await make(tab).click();
    await expect(tab.getByText("Someone just took theo-park. Try another.").first()).toBeVisible();
    await expect(nameField(tab)).toHaveValue("Tess Typed");
  }
  await plain.close();
});

test("ACC-3: declined on GitHub, S4 says it didn't finish and nobody is signed in", async ({ page, context }) => {
  await byGitHub(page, "declines");
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await expect(page.getByText(words("Sign-in didn't finish. Try again."))).toBeVisible();
  expect(await sessionOf(context)).toBeFalsy();
});

test("ACC-4: an unverified primary is nobody's and S7 asks for one; its real owner, signing in by email, gets their own new account", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const email = address("victim");
  const una = hubber("una", { name: "Una Verified", email, emails: listed(email, false) }); // public too, and still not verified
  await byGitHub(page, una);
  await onEmailStep(page);
  const taker = (await holder(una))!;
  expect(taker.email ?? null).toBeNull();
  expect(await authAdapter().getUserByEmail!(email), "someone got the unverified address").toBeNull();

  const context = await another(browser); // the address's real owner
  const theirs = await context.newPage();
  await theirs.goto(`${base}/signup`, { waitUntil: "networkidle" });
  await emailField(theirs).fill(email);
  await theirs.getByRole("button", { name: "Email me a link" }).click();
  await onS5(theirs, email);
  await pressLink(theirs, linkIn((await mailTo(email)).text));
  await onS7(theirs);
  await expect(emailField(theirs)).toHaveCount(0);
  await expect(nameField(theirs), "someone else's GitHub name").toHaveValue("");
  const real = (await authAdapter().getSessionAndUser!((await sessionOf(context))!))!.user;
  expect(real.email).toBe(email);
  expect(real.id).not.toBe(taker.id);
  expect((await holder(una))!.id, "the GitHub account moved").toBe(taker.id);
  await context.close();
});

test("ACC-5: a GitHub sign-in with an existing account's address, in any case, gets S4's words, no session and no accounts row", async ({ page, context }) => {
  const email = address("maya");
  const user = await authAdapter().createUser!({ id: randomUUID(), email, emailVerified: new Date() }); // as an email link makes it
  for (const [from, given] of [["/login", email], ["/signup", email.replace("maya", "Maya")]] as const) {
    const other = hubber("maya-hub", { name: "Maya Hub", email: given, emails: listed(given, true) });
    await byGitHub(page, other, from);
    await expect(page).toHaveURL((url) => url.pathname === "/login");
    await expect(page.getByText(words(`That email already has a ${brand.name} account. Sign in with an email link instead.`))).toBeVisible();
    expect(await sessionOf(context), "signed in").toBeFalsy();
    expect(await authAdapter().getAccount!(String(other.id), "github"), "an accounts row").toBeNull();
  }
  expect(await authAdapter().getUserByEmail!(email)).toMatchObject({ id: user.id, name: null });
});

test("ACC-6: GitHub gives no email: /admin leads to S7's email step until the link is used, then the page is made", async ({ page }) => {
  test.setTimeout(90_000);
  const nan = hubber("nan", { name: "Nan Mail" }), email = address("nan");
  await byGitHub(page, nan);
  await onEmailStep(page);
  await expect(page.getByRole("textbox").first()).toHaveAccessibleName("Your email"); // the extra field is first
  await expect(page.getByText(words("We use it to warn you before anything happens to your page."))).toBeVisible();
  await expect(nameField(page)).toHaveValue("Nan Mail");
  await shoot(page, "welcome-email");
  for (const path of ["/admin", "/admin/stats"]) {
    await page.goto(base + path);
    await onEmailStep(page);
  }

  await fillS7(page, email, "nan-pots", "Nan Pots");
  await onS5(page, email);
  const link = linkIn((await mailTo(email)).text);
  expect(await pageOf(nan), "a page before the link").toBeUndefined();
  await page.goto(`${base}/admin`);
  await onEmailStep(page);
  await page.goto(link); // opening it only looks (ACC-2)
  expect(await pageOf(nan), "a page before the link's button").toBeUndefined();
  await page.goto(`${base}/admin`);
  await onEmailStep(page);

  await pressLink(page, link);
  await finish(page, "nan-pots", "Nan Pots");
  const id = await pageOf(nan);
  expect(id, "the page is the GitHub account's").toBeTruthy();
  expect(await readProfile(id!)).toMatchObject({ handle: "nan-pots", name: "Nan Pots" });
  expect((await holder(nan))!.email).toBe(email);
  await page.goto(`${base}/admin`);
  await made(page);
});

test("ACC-6: the email step sends E2, in its words", async ({ page }) => {
  const email = address("eve");
  await byGitHub(page, hubber("eve"));
  await onEmailStep(page);
  await fillS7(page, email, "eve-pots", "Eve Pots");
  await onS5(page, email);
  const { subject, text } = await mailTo(email);
  expect(subject).toBe(`Confirm your new email for ${brand.name}`);
  const link = linkIn(text);
  expect(link.startsWith(`${base}/`), link).toBe(true);
  expect(text.replaceAll("’", "'")).toContain(`Open this to use ${email} for ${brand.address}/eve-pots: ${link}. Didn't ask? Ignore this.`);
});

test("ACC-6: an address that already has an account gets no link, joins nothing and makes no page", async ({ page }) => {
  const email = address("taken"), ida = hubber("ida");
  const user = await authAdapter().createUser!({ id: randomUUID(), email, emailVerified: new Date() });
  await byGitHub(page, ida);
  await onEmailStep(page);
  await fillS7(page, email, "ida-pots", "Ida Pots");
  await onS5(page, email); // the same answer as for any address (ACC-7)
  const { text } = await mailTo(email);
  expect(text).toContain(`Someone tried to use this address for another ${brand.name} page. Nothing changed.`);
  expect(text).not.toMatch(/https?:\/\//);
  expect((await holder(ida))!.id).not.toBe(user.id);
  expect((await holder(ida))!.email ?? null).toBeNull();
  expect(await pageOf(ida)).toBeUndefined();
});

test("ACC-6: with JavaScript off the step is the server's: no address or a bad one makes no page, a good one does once its link is used", async ({ page, context, browser }) => {
  test.setTimeout(60_000);
  const ned = hubber("ned"), email = address("ned");
  await byGitHub(page, ned);
  await onEmailStep(page);
  const plain = await another(browser, { javaScriptEnabled: false });
  await plain.addCookies(await context.cookies());
  const noScript = await plain.newPage();
  const refused = async (why: string) => {
    await expect(noScript).toHaveURL((url) => url.pathname === "/welcome");
    await expect(emailField(noScript)).toBeVisible();
    expect(await pageOf(ned), why).toBeUndefined();
    expect(await profileByHandle("ned-pots"), why).toBeUndefined();
  };
  const submit = async () => {
    const answered = noScript.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/welcome");
    await make(noScript).click();
    await (await answered).finished();
  };

  await noScript.goto(`${base}/welcome`);
  await handleField(noScript).fill("ned-pots");
  await nameField(noScript).fill("Ned Pots");
  await emailField(noScript).evaluate((el) => el.remove()); // a form from before, or made by hand: it never names the address
  await submit();
  await refused("no address at all");

  await noScript.goto(`${base}/welcome`);
  await handleField(noScript).fill("ned-pots");
  await nameField(noScript).fill("Ned Pots");
  await emailField(noScript).fill("not-an-address");
  await submit();
  await refused("a bad address");
  await expect(emailField(noScript)).toHaveValue("not-an-address"); // what was typed stays
  await expect(handleField(noScript)).toHaveValue("ned-pots");
  await expect(nameField(noScript)).toHaveValue("Ned Pots");

  await emailField(noScript).fill(email);
  await make(noScript).click();
  await onS5(noScript, email);
  expect(await pageOf(ned), "a page before the link").toBeUndefined();
  await pressLink(noScript, linkIn((await mailTo(email)).text));
  await finish(noScript, "ned-pots", "Ned Pots");
  expect(await readProfile((await pageOf(ned))!)).toMatchObject({ handle: "ned-pots", name: "Ned Pots" });
  await plain.close();
});
