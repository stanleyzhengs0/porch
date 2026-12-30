// R2.8 (#67): from an emailed link (S3, S5, S6) to S7, and from S7 to a page of your own.
// A server with sign-up open and a database of its own; run on one project, which sets the sizes itself: --project=desktop-light.
// ACC-1 goes the whole way through the email stand-in (e2e/fakes.ts). HAN-8 starts from a session written as Auth.js writes it, since
// off Vercel every sender is one network to the limiter, and it lets 20 emails an hour go.
import { test, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { brand } from "../src/lib/brand.ts";
import { authAdapter, claimHandle, close, profileByHandle, profileOfUser, readLinks, readProfile } from "../src/db/index.ts";
import { end, makePage } from "../src/db/testing.ts";
import { cookie, ownerGitHubId } from "./owner.ts";

const base = "http://localhost:3151", fakes = "http://127.0.0.1:3190";
const shared = process.env.DATABASE_URL!;
const own = Object.assign(new URL(shared), { pathname: "/porch_e2e_welcome" }).href;
const secret = "e2e-only-secret-e2e-only-secret-0", support = "help@e2e.test";
const env = { ...process.env, DATABASE_URL: own, PORCH_URL: base, PORCH_FAKES: fakes, PORCH_OPEN: "1", HANDLE_HASH_KEY: "k".repeat(32), SUPPORT_EMAIL: support,
  AUTH_SECRET: secret, AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId };
let server: ChildProcess | undefined;
const answers = () => fetch(`${base}/me.jpg`, { headers: { connection: "close" } }).then((r) => r.ok, () => false);

test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own port and database, and sets the sizes itself");
  test.setTimeout(120_000);
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env, stdio: ["ignore", "ignore", "inherit"] });
  process.env.DATABASE_URL = own; // this file's reads and writes too: both clients open again on it
  await end();
  await close();
  const theo = await makePage({ handle: "theo-park", name: "Theo Park", bio: "Field recordings.", time_zone: "UTC" }); // someone else's page
  expect(await claimHandle(theo, "theo.before")).toBeUndefined(); // a name it has too
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", new URL(base).port], { env, detached: true, stdio: "ignore" });
  await expect.poll(answers, { timeout: 60_000 }).toBe(true);
});
test.afterAll(async () => {
  process.env.DATABASE_URL = shared; // the worker's next file reads the run's own database
  await end();
  await close();
  if (!server) return;
  try { process.kill(-server.pid!); } catch {} // already gone
  await expect.poll(answers, { timeout: 15_000 }).toBe(false); // a failed test starts a new worker, which needs the port back
});

// "'" in the spec is typed ' or ’
const words = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("'", "['’]")}$`);
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const address = (who: string) => `${who}-${randomUUID().slice(0, 8)}@e2e.test`;
const sessionOf = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === "authjs.session-token")?.value;

// S7's parts. The handle is asked first; the other field has S7's own label.
const handleField = (page: Page) => page.getByRole("textbox").first();
const nameField = (page: Page) => page.getByLabel("What should we call you?");
const make = (page: Page) => page.getByRole("button", { name: "Make my page" });
async function onS7(page: Page) {
  await expect(page).toHaveURL((url) => url.pathname === "/welcome");
  await expect(heading(page)).toHaveText("Pick your name");
  await page.waitForLoadState("networkidle"); // its script is ready, so nothing typed is lost
}
// Types a name until its live answer shows.
async function typed(page: Page, name: string, answer: string) {
  await expect(async () => {
    await handleField(page).fill("");
    await handleField(page).fill(name);
    await expect(page.getByText(words(answer)).first()).toBeVisible({ timeout: 2500 });
  }).toPass({ timeout: 15_000 });
}
const free = (page: Page, name: string) => typed(page, name, `${name} is free`);
const made = (page: Page) => expect(page).toHaveURL((url) => /^\/admin(\/|$)/.test(url.pathname)); // S8, or the stats until it lands (R2.11)

// S3: type the address, press the button, arrive on S5.
async function signUp(page: Page, email: string, query = "") {
  await page.goto(`${base}/signup${query}`);
  await expect(heading(page)).toHaveText("Make your page");
  await page.getByLabel("Your email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/login/sent");
  await expect(heading(page)).toHaveText("Check your email");
}
type Sent = { body: { to: string[]; text: string } };
// E1's link: the newest email to the address, past the `had` it already got.
async function emailedLink(email: string, had = 0) {
  const inbox = async () => ((await (await fetch(`${fakes}/_sent?path=/emails`)).json()) as Sent[]).filter((s) => s.body.to.includes(email));
  await expect.poll(async () => (await inbox()).length, { message: `an email to ${email}` }).toBe(had + 1);
  return (await inbox()).at(-1)!.body.text.match(/https?:\/\/\S+/)![0].replace(/\.$/, "");
}
// S6, and its button.
async function signIn(page: Page, link: string, email: string) {
  await page.goto(link);
  await expect(heading(page)).toHaveText(`Sign in to ${brand.name}`);
  await expect(page.getByText(`as ${email}`, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}
async function expired(page: Page, link: string) {
  await page.goto(link);
  await expect(heading(page)).toHaveText("That link has expired");
  await expect(page.getByText("Ask for a new one.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Email me a new link" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
}
// Makes the link's row as old as if `minutes` had gone by: Auth.js's own read takes the row out, and its own write puts it back.
async function age(link: string, minutes: number) {
  const q = new URL(link).searchParams, identifier = q.get("email")!;
  const token = createHash("sha256").update(q.get("token")! + secret).digest("hex");
  const row = await authAdapter().useVerificationToken!({ identifier, token });
  expect(row, "the link's row").toBeTruthy();
  await authAdapter().createVerificationToken!({ identifier, token, expires: new Date(row!.expires.getTime() - minutes * 60_000) });
}

// Someone signed in who has no page yet: their user's id.
async function person(context: BrowserContext) {
  const user = await authAdapter().createUser!({ id: randomUUID(), email: address("person"), emailVerified: new Date() });
  const sessionToken = randomUUID();
  await authAdapter().createSession!({ sessionToken, userId: user.id, expires: new Date(Date.now() + 86_400_000) });
  await context.addCookies([cookie(sessionToken)]);
  return user.id;
}
// What anyone else sees at an address.
async function visit(browser: Browser, path: string, look: (page: Page) => Promise<void>, status = 200) {
  const context = await browser.newContext();
  const page = await context.newPage();
  expect((await page.goto(base + path))?.status(), path).toBe(status);
  await look(page);
  await context.close();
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

test("ACC-1: from S3, the email arrives, S5 and S6 show their words, S6's button signs in and S7 opens", async ({ page, context }) => {
  const email = address("maya");
  await signUp(page, email);
  await expect(page.getByText(`We sent a link to ${email}. It works for one hour.`, { exact: true })).toBeVisible();
  await expect(page.getByText(/^Send it again in \d+s$/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Use a different email" })).toBeVisible();

  const link = await emailedLink(email);
  await page.goto(link);
  expect(await sessionOf(context), "opening the link signed in").toBeUndefined();
  expect(await authAdapter().getUserByEmail!(email), "opening the link made the account").toBeNull();
  await signIn(page, link, email);
  await onS7(page);
  const user = (await authAdapter().getSessionAndUser!((await sessionOf(context))!))!.user;
  expect(user.email).toBe(email);
  expect(user.emailVerified).toBeTruthy();
  expect(await profileOfUser(user.id), "a page before S7 is filled in").toBeUndefined();
});

test("ACC-1: the link works once", async ({ page, browser }) => {
  const email = address("once");
  await signUp(page, email);
  const link = await emailedLink(email);
  await signIn(page, link, email);
  await onS7(page);

  const other = await browser.newContext();
  await expired(await other.newPage(), link);
  // nor for a press sent again without looking at S6
  const token = new URL(link).searchParams.get("token")!;
  await other.request.post(`${base}/api/auth/callback/email`, { form: { email, token, next: "/welcome" }, headers: { origin: base, "sec-fetch-site": "same-origin" }, maxRedirects: 0 });
  expect(await sessionOf(other), "a used link signed in again").toBeUndefined();
  await other.close();
});

test("ACC-1: the link works for one hour: at 58 minutes it opens S7, at 61 it has expired, and a new one opens S7", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const early = address("early"), late = address("late");
  await signUp(page, early);
  const inTime = await emailedLink(early);
  await age(inTime, 58);
  await signIn(page, inTime, early);
  await onS7(page);

  const context = await browser.newContext();
  const slow = await context.newPage();
  await signUp(slow, late);
  const old = await emailedLink(late);
  await slow.goto(old); // S6 opened in time, its button pressed too late
  const button = slow.getByRole("button", { name: "Sign in", exact: true });
  await expect(button).toBeVisible();
  await age(old, 61);
  await button.click();
  await expect(slow.locator("main")).toContainText("That link has expired");
  expect(await sessionOf(context), "an expired link signed in").toBeUndefined();

  await signUp(slow, late); // a link opened too late
  const older = await emailedLink(late, 1);
  await age(older, 61);
  await expired(slow, older);
  await slow.getByRole("button", { name: "Email me a new link" }).click();
  await expect(heading(slow)).toHaveText("Check your email");
  await signIn(slow, await emailedLink(late, 2), late);
  await onS7(slow);
  await context.close();
});

test("ACC-1: a name brought to S3 is said there, and is still there on S7 when the link opens in another browser", async ({ page, browser }) => {
  const email = address("willow");
  await signUp(page, email, "?handle=willow-and-fern");
  const link = await emailedLink(email);
  await page.goto(`${base}/signup?handle=willow-and-fern`);
  await expect(page.locator("main")).toContainText(`${brand.address}/willow-and-fern is next.`);
  await page.goto(`${base}/signup`);
  await expect(page.locator("main")).not.toContainText("is next.");

  const context = await browser.newContext(); // the mail app's own
  const theirs = await context.newPage();
  await signIn(theirs, link, email);
  await onS7(theirs);
  await expect(handleField(theirs)).toHaveValue("willow-and-fern");
  await nameField(theirs).fill("Willow Fern");
  await make(theirs).click();
  await made(theirs);
  await visit(browser, "/willow-and-fern", (p) => expect(heading(p)).toHaveText("Willow Fern"));
  await context.close();
});

test("ACC-1: someone who made a page signs in with another link and lands on it, not on S7", async ({ page, context }) => {
  const email = address("back");
  await signUp(page, email);
  await signIn(page, await emailedLink(email), email);
  await onS7(page);
  await free(page, "back-again");
  await nameField(page).fill("Bea Back");
  await make(page).click();
  await made(page);
  await context.clearCookies();

  await signUp(page, email);
  await signIn(page, await emailedLink(email, 1), email);
  await made(page);
  const { user } = (await authAdapter().getSessionAndUser!((await sessionOf(context))!))!;
  expect(await profileOfUser(user.id)).toBe((await profileByHandle("back-again"))!.id);
});

test("HAN-8: S7 has its words and two empty fields, and Sign out leaves", async ({ page, context }) => {
  test.setTimeout(60_000);
  await person(context);
  await page.goto(`${base}/welcome`);
  await onS7(page);
  await expect(page.getByText(words("This is the address you'll put in your bios. You can change it later, and the old one keeps working."))).toBeVisible();
  await expect(page.locator("main")).toContainText(`${brand.address}/`);
  await expect(page.getByRole("textbox")).toHaveCount(2);
  await expect(handleField(page)).toHaveValue("");
  await expect(nameField(page)).toHaveValue("");
  await expect(make(page)).toBeVisible();
  await shoot(page, "welcome");
  const token = (await sessionOf(context))!;
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.poll(() => sessionOf(context)).toBeFalsy();
  expect(await authAdapter().getSessionAndUser!(token), "the session still works").toBeNull();
});

test("HAN-8: someone signed in with no page is sent to S7 from /admin and from S3; signed out, S7 sends them to sign in", async ({ page, context }) => {
  await page.goto(`${base}/welcome`);
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await person(context);
  for (const path of ["/admin", "/admin/stats", "/signup"]) {
    await page.goto(base + path);
    await onS7(page);
  }
});

test("HAN-8: S7 answers as a name is typed, in the same words for taken, once used, reserved and retired", async ({ page, context }) => {
  test.setTimeout(120_000);
  // a deleted account's name, as only src/db may write it
  execFileSync(process.execPath, ["src/db/public-page.test.ts", "retire", "gone-for-good"], { env, stdio: ["ignore", "ignore", "inherit"] });
  await person(context);
  await page.goto(`${base}/welcome`);
  await onS7(page);
  await free(page, "maya.clay");
  for (const name of ["theo-park", "theo.before", "settings", "gone-for-good"]) await typed(page, name, `${name} is taken. Try ${name}-1 or add a word.`);
  await shoot(page, "welcome-taken");
  await typed(page, "instagram", `instagram is held for its owner. If that's you, write to ${support}.`);
  await typed(page, "ab", "Use 3 to 30 characters.");
  await typed(page, "two--dashes", "Use letters, numbers, dots, dashes and underscores, starting and ending with a letter or number.");
  await free(page, "maya.clay"); // and back
  expect(await profileByHandle("maya.clay"), "asking took the name").toBeUndefined();
});

test("HAN-8: S7 makes the page at /{handle}, with the name, no links, in the Paper look", async ({ page, context, browser }) => {
  test.setTimeout(60_000);
  const user = await person(context);
  await page.goto(`${base}/welcome`);
  await onS7(page);
  await free(page, "maya.pots");
  await nameField(page).fill("Maya O’Clay & Co");
  await make(page).click();
  await made(page);

  const id = await profileOfUser(user);
  expect(id, "the page is the signed-in person's").toBeTruthy();
  expect(await profileByHandle("maya.pots")).toEqual({ id, handle: "maya.pots" });
  expect(await readLinks(id!, true)).toEqual([]);
  await visit(browser, "/maya.pots", async (theirs) => {
    await expect(heading(theirs)).toHaveText("Maya O’Clay & Co");
    await expect(theirs).toHaveTitle("Maya O’Clay & Co");
    await expect(theirs.locator("main ul, a[data-link]")).toHaveCount(0);
    await expect(theirs.locator(".bio")).toHaveCount(0);
    await expect(theirs.locator(".polaroid")).toBeVisible();
    await expect(theirs.locator(".polaroid img")).toHaveCount(0); // no photo yet: the name's first letter
    await expect(theirs.locator(".polaroid .letter")).toHaveText("M");
    // globals.css's --paper
    for (const [colorScheme, paper] of [["light", "rgb(243, 243, 242)"], ["dark", "rgb(18, 18, 18)"]] as const) {
      await theirs.emulateMedia({ colorScheme });
      await expect(theirs.locator("body")).toHaveCSS("background-color", paper);
    }
    await shoot(theirs, "welcome-new-page");
  });
});

test("HAN-8: a name typed in capitals makes the page at its lowercase address", async ({ page, context, browser }) => {
  const user = await person(context);
  await page.goto(`${base}/welcome`);
  await onS7(page);
  await handleField(page).fill("Fern.Works");
  await nameField(page).fill("Fern Works");
  await make(page).click();
  await made(page);
  expect((await readProfile((await profileOfUser(user))!)).handle).toBe("fern.works");
  await visit(browser, "/fern.works", (p) => expect(heading(p)).toHaveText("Fern Works"));
});

test("HAN-8: a name someone took since the answer says so, keeps what was typed and makes no page; another name then works", async ({ page, context, browser }) => {
  const user = await person(context);
  await page.goto(`${base}/welcome`);
  await onS7(page);
  await free(page, "just-missed");
  await nameField(page).fill("Second Sam");
  await makePage({ handle: "just-missed", name: "First Fay", bio: "", time_zone: "UTC" });
  await make(page).click();
  await expect(page.getByText(words("Someone just took just-missed. Try another.")).first()).toBeVisible();
  await expect(handleField(page)).toHaveValue("just-missed");
  await expect(nameField(page)).toHaveValue("Second Sam");
  expect(await profileOfUser(user), "a page with no name of its own").toBeUndefined();
  await visit(browser, "/just-missed", (p) => expect(heading(p)).toHaveText("First Fay"));

  await free(page, "just-made-it");
  await make(page).click();
  await made(page);
  await visit(browser, "/just-made-it", (p) => expect(heading(p)).toHaveText("Second Sam"));
});

test("HAN-8: pressing the button twice makes the one page and shows no error", async ({ page, context }) => {
  const user = await person(context);
  await page.goto(`${base}/welcome`);
  await onS7(page);
  await free(page, "double-press");
  await nameField(page).fill("Dot Double");
  await make(page).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); setTimeout(() => b.click(), 20); });
  await made(page);
  expect((await profileByHandle("double-press"))!.id).toBe(await profileOfUser(user));
});

test("HAN-8: a second submit, from a tab left open, makes no second page and changes nothing; S7 is closed to someone with a page", async ({ page, context, browser }) => {
  const user = await person(context);
  const left = await context.newPage();
  for (const [tab, handle, name] of [[page, "first-tab", "First Tab"], [left, "second-tab", "Second Tab"]] as const) {
    await tab.goto(`${base}/welcome`);
    await onS7(tab);
    await free(tab, handle);
    await nameField(tab).fill(name);
  }
  await make(page).click();
  await made(page);
  const id = await profileOfUser(user);
  expect(id).toBeTruthy();

  await make(left).click();
  await made(left);
  expect(await profileOfUser(user)).toBe(id);
  expect(await profileByHandle("second-tab"), "the second submit took a name").toBeUndefined();
  expect(await readProfile(id!)).toMatchObject({ handle: "first-tab", name: "First Tab" });
  await visit(browser, "/first-tab", (p) => expect(heading(p)).toHaveText("First Tab"));
  await visit(browser, "/second-tab", (p) => expect(heading(p)).toHaveText("No page here"), 404);

  await page.goto(`${base}/welcome`);
  await made(page);
});

test("HAN-8: two submits at the same moment with two names make one page, with one name", async ({ page, context }) => {
  const user = await person(context);
  const other = await context.newPage();
  const tabs = [[page, "same-moment-a"], [other, "same-moment-b"]] as const;
  for (const [tab, handle] of tabs) {
    await tab.goto(`${base}/welcome`);
    await onS7(tab);
    await free(tab, handle);
    await nameField(tab).fill("Sim Same");
  }
  await Promise.all(tabs.map(([tab]) => make(tab).click()));
  for (const [tab] of tabs) await made(tab);
  const pages = (await Promise.all(tabs.map(([, handle]) => profileByHandle(handle)))).filter(Boolean);
  expect(pages).toHaveLength(1);
  expect(pages[0]!.id).toBe(await profileOfUser(user));
});
