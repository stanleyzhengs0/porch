// R2.6 (#65): signing in with an emailed link (S3 to S6, E1) and the closed state. Run on one project: --project=desktop-light.
// Each half starts a production server and a database of its own, with PORCH_OPEN set or unset, so neither depends on what the shared
// servers in playwright.config.ts are set to. Emails are read from the stand-in Playwright starts (e2e/fakes.ts).
import { test, expect, type Page } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { brand } from "../src/lib/brand.ts";
import { ownerGitHubId } from "./owner.ts";

const fakes = "http://127.0.0.1:3190";
const tag = randomUUID().slice(0, 8);
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// The env of one server: its own database, the test keys, the stand-ins, and sign-up open or not.
function envOf(port: number, database: string, open: boolean) {
  return {
    ...process.env,
    DATABASE_URL: Object.assign(new URL(process.env.DATABASE_URL!), { pathname: `/${database}` }).href,
    PORCH_URL: `http://localhost:${port}`, PORCH_FAKES: fakes, PORCH_OPEN: open ? "1" : undefined, // undefined: left out of the child's env
    AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId,
  };
}
type Env = ReturnType<typeof envOf>;

async function serve(port: number, env: Env) {
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env, stdio: ["ignore", "ignore", "inherit"] });
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env, detached: true, stdio: ["ignore", "ignore", "inherit"] });
  for (let i = 0; i < 240; i++) {
    if (server.exitCode !== null) throw new Error(`the server on ${port} exited with ${server.exitCode}`);
    if (await fetch(`http://localhost:${port}/me.jpg`).then((r) => r.ok, () => false)) return server;
    await wait(250);
  }
  stop(server);
  throw new Error(`the server on ${port} never answered`);
}
const stop = (server?: ChildProcess) => { try { if (server?.pid) process.kill(-server.pid); } catch {} }; // already gone

// One call of Auth.js's adapter on that server's database, in a process of its own: this worker's client is the shared database's.
function adapter(env: Env, method: string, arg: unknown) {
  const script = `import { authAdapter, close } from "./src/db/index.ts";
    const [method, arg] = JSON.parse(process.env.CALL);
    console.log(JSON.stringify((await authAdapter()[method](arg)) ?? null));
    await close();`;
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", script], { env: { ...env, CALL: JSON.stringify([method, arg]) }, encoding: "utf8" });
  return JSON.parse(out.trim().split("\n").at(-1)!);
}

// S4: type the address, press the button, arrive on S5.
async function ask(page: Page, login: string, email: string) {
  await page.goto(login);
  await page.getByLabel("Your email").fill(email);
  const posted = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("button", { name: "Email me a link" }).click();
  const status = (await posted).status();
  await expect(page).toHaveURL(/\/login\/sent(\?|$)/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  return status;
}

type Sent = { body: { to: string[]; subject: string; text: string } };
const inbox = async (email: string) => ((await (await fetch(`${fakes}/_sent?path=/emails`)).json()) as Sent[]).filter((s) => s.body.to.includes(email));
// E1's link: the newest email to the address, past the `had` it already got.
async function emailedLink(email: string, had = 0) {
  await expect.poll(async () => (await inbox(email)).length, { message: `an email to ${email}` }).toBeGreaterThan(had);
  const { text } = (await inbox(email)).at(-1)!.body;
  const link = text.match(/https?:\/\/\S+/)?.[0].replace(/[.,]+$/, "");
  expect(link, `a link in "${text}"`).toBeTruthy();
  return link!;
}

const sessionOf = async (page: Page) => (await page.context().cookies()).find((c) => c.name === "authjs.session-token")?.value;
const onlyOneProject = () => test.skip(test.info().project.name !== "desktop-light", "one project: it has its own ports and databases");

test.describe("sign-up open", () => {
  test.describe.configure({ mode: "serial" });
  const base = "http://localhost:3121";
  const env = envOf(3121, "porch_e2e_signin_open", true);
  const owner = `owner-${tag}@e2e.test`;
  let server: ChildProcess | undefined;

  test.beforeAll(async () => {
    onlyOneProject();
    test.setTimeout(120_000);
    server = await serve(3121, env);
    const user = adapter(env, "createUser", { id: randomUUID(), email: owner, emailVerified: null });
    adapter(env, "linkAccount", { userId: user.id, type: "oauth", provider: "github", providerAccountId: ownerGitHubId });
  });
  test.afterAll(() => stop(server));

  test("ACC-2: fetching the emailed link three times signs nobody in and leaves it usable", async ({ page, request }) => {
    const email = `scanned-${tag}@e2e.test`;
    await ask(page, `${base}/login`, email);
    const link = await emailedLink(email);

    // a mail scanner: no cookies of the person's, follows redirects, presses nothing
    for (let i = 1; i <= 3; i++) {
      const res = await request.get(link);
      expect(res.status(), `fetch ${i}`).toBe(200);
      expect((await request.storageState()).cookies.filter((c) => /session-token/.test(c.name)), `fetch ${i}`).toEqual([]);
    }
    expect(adapter(env, "getUserByEmail", email), "a fetch made the account").toBeNull();

    // S6, opened by the person: still nothing until the button
    await page.goto(link);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Sign in to ${brand.name}`);
    await expect(page.getByText(`as ${email}`)).toBeVisible();
    expect(await sessionOf(page), "opening the link signed in").toBeUndefined();

    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(() => sessionOf(page), { message: "a session after the button" }).toBeTruthy();
    expect(adapter(env, "getSessionAndUser", await sessionOf(page)).user.email).toBe(email);
  });

  test("ACC-7: a known and an unknown address give the same page, status and words", async ({ browser }) => {
    const known = `known-${tag}@e2e.test`, unknown = `never-${tag}@e2e.test`;
    adapter(env, "createUser", { id: randomUUID(), email: known, emailVerified: null });
    const answers = [];
    for (const email of [known, unknown]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const status = await ask(page, `${base}/login`, email);
      const words = (await page.locator("body").innerText()).replaceAll(email, "{email}").replace(/\b\d+s\b/g, "{n}s"); // S5 counts down to "Send it again"
      expect(words).toContain("We sent a link to {email}. It works for one hour.");
      answers.push({ status, path: new URL(page.url()).pathname, title: await page.title(), words, again: (await page.reload())?.status() });
      await emailedLink(email); // both really are sent one
      await context.close();
    }
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[0].again).toBe(200);
  });

  test("ACC-8: once PORCH_OPEN is on, S3 is the sign-up form", async ({ page }) => {
    await page.goto(`${base}/signup`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make your page");
    await expect(page.getByLabel("Your email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Email me a link" })).toBeVisible();
    await expect(page.getByText(/isn[’']t open yet/)).toHaveCount(0);
  });

  // The whole way through: S4 with `next`, the email, S6's button. The bad ones ask for ?days=30, so keeping only their path would show.
  for (const [what, next, lands] of [
    ["a page inside /admin is where the person lands", "/admin/stats?days=30", "/admin/stats?days=30"],
    ["next to another host is ignored", "https://evil.example/admin/stats?days=30", "/admin/stats"],
    ["next to //host is ignored", "//evil.example/admin/stats?days=30", "/admin/stats"],
    ["next to /ops is ignored", "/ops", "/admin/stats"],
  ])
    test(`ACC-10: ${what}`, async ({ page }) => {
      const had = (await inbox(owner)).length;
      await ask(page, `${base}/login?${new URLSearchParams({ next })}`, owner);
      await page.goto(await emailedLink(owner, had));
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page).toHaveURL(base + lands);
      await expect(page.getByRole("heading", { name: "Stats", level: 1 })).toBeVisible();
    });
});

test.describe("sign-up closed", () => {
  const base = "http://localhost:3122";
  let server: ChildProcess | undefined;

  test.beforeAll(async () => {
    onlyOneProject();
    test.setTimeout(120_000);
    server = await serve(3122, envOf(3122, "porch_e2e_signin_closed", false));
  });
  test.afterAll(() => stop(server));

  test("ACC-8: PORCH_OPEN unset, S3 has the closed words and no form, and S4 still has the owner's way in", async ({ page }) => {
    expect((await page.goto(`${base}/signup`))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(new RegExp(`^${brand.name} isn[’']t open yet$`));
    await expect(page.getByText("Only its owner can sign in for now.", { exact: true })).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
    await expect(page.getByRole("textbox")).toHaveCount(0);

    await page.goto(`${base}/login`);
    await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
  });
});
