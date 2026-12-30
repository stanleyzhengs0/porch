// R2.9 (#68): anyone's GitHub sign-in while sign-up is open: which address it may use, and whose account it opens. Real sign-ins through
// Auth.js's own core and src/lib/signin.ts's config, on a throwaway database. GitHub is answered here; the emailed link is caught, not sent.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { Auth, setEnvDefaults, type AuthConfig } from "@auth/core";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
Object.assign(process.env, { AUTH_SECRET: "test-secret-test-secret-test-secret", AUTH_GITHUB_ID: "test-id", AUTH_GITHUB_SECRET: "test-secret", OWNER_GITHUB_ID: "4242" });
delete process.env.PORCH_FAKES;
const { authConfig } = await import("../lib/signin.ts");
const { close } = await import("./index.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
after(async () => { await sql.end(); await close(); await drop(url); });
beforeEach(async () => { process.env.PORCH_OPEN = "1"; await sql`DELETE FROM users`; });

const origin = "http://localhost:3999";
type Provider = { id: string; type: string; options?: Record<string, unknown> };
const providersOf = (config: { providers: unknown }) => (config.providers as (Provider | (() => Provider))[]).map((p) => (typeof p === "function" ? p() : p));

// A browser with its cookies, and the last link the email provider was asked to send.
function browser() {
  const jar = new Map<string, string>();
  const caught: { link?: string } = {};
  const sendVerificationRequest = async ({ url }: { url: string }) => { caught.link = url; };
  const send = async (path: string, form?: Record<string, string>) => {
    const real = authConfig();
    const providers = providersOf(real).map((p) => (p.type === "email" ? { ...p, sendVerificationRequest, options: { ...p.options, sendVerificationRequest } } : p));
    const config = { ...real, providers: providers as unknown as AuthConfig["providers"] } as AuthConfig;
    setEnvDefaults(process.env, config); // what NextAuth() does with the same config
    const headers = { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") };
    const res = await Auth(new Request(`${origin}/api/auth${path}`, form ? { method: "POST", headers, body: new URLSearchParams(form) } : { headers }), config);
    for (const c of res.headers.getSetCookie()) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    return res;
  };
  const csrf = async () => (await (await send("/csrf")).json()).csrfToken as string;
  return { send, csrf, caught, session: () => jar.get("authjs.session-token") || undefined };
}

// Asks for a link and uses it, as S6's button does.
async function byEmail(email: string) {
  const provider = providersOf(authConfig()).find((p) => p.type === "email")!;
  const asks = browser(), uses = browser();
  await asks.send(`/signin/${provider.options?.id ?? provider.id}`, { csrfToken: await asks.csrf(), email });
  assert.ok(asks.caught.link, `no link to ${email}`);
  await uses.send(asks.caught.link.slice(`${origin}/api/auth`.length));
  assert.ok(uses.session(), `no session for ${email}`);
  return userOf(uses.session()!);
}

type Listed = { email: string; primary: boolean; verified: boolean };
const primary = (email: string, verified: boolean): Listed => ({ email, primary: true, verified });
// GitHub's round trip. `shown` is the account's public address; `list` is what /user/emails answers, or undefined when it fails.
async function byGitHub(id: number, shown: string | null, list: Listed[] | undefined) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const at = input instanceof Request ? input.url : String(input);
    if (at.startsWith("https://github.com/login/oauth/access_token")) return Response.json({ access_token: "gho_test", token_type: "bearer", scope: "read:user,user:email" });
    if (at === "https://api.github.com/user") return Response.json({ id, login: `gh${id}`, name: `gh${id}`, avatar_url: null, email: shown });
    if (at.startsWith("https://api.github.com/user/emails")) return list ? Response.json(list) : Response.json({ message: "no" }, { status: 500 });
    throw new Error(`the test tried to reach ${at}`);
  }) as typeof fetch;
  try {
    const b = browser();
    const authorize = new URL((await b.send("/signin/github", { csrfToken: await b.csrf() })).headers.get("location")!);
    const back = await b.send(`/callback/github?code=test-code&state=${authorize.searchParams.get("state")}`);
    return { ...b, location: back.headers.get("location") ?? "" };
  } finally {
    globalThis.fetch = real;
  }
}

const userOf = async (token: string) => (await sql`SELECT user_id FROM sessions WHERE session_token = ${token}`)[0]?.user_id as string;
const emailOf = async (id: string) => (await sql`SELECT email FROM users WHERE id = ${id}`)[0]?.email as string | null;
const holders = async (email: string) => (await sql`SELECT id FROM users WHERE lower(email) = lower(${email})`).map((r) => r.id as string);
const signedIn = async (b: { session: () => string | undefined }, why: string) => { assert.ok(b.session(), `no session: ${why}`); return userOf(b.session()!); };

test("ACC-3: a new GitHub account gets its user, and GitHub's token is in no table", async () => {
  const id = await signedIn(await byGitHub(7, null, [primary("seven@github.test", true)]), "a new account");
  assert.deepEqual((await sql`SELECT user_id, provider, provider_account_id FROM accounts`).map((r) => ({ ...r })), [{ user_id: id, provider: "github", provider_account_id: "7" }]);
  for (const { table_name: t } of await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`)
    assert.equal((await sql`SELECT 1 FROM ${sql(t)} x WHERE x::text LIKE '%gho_test%'`).length, 0, `${t} keeps GitHub's token`);
});

test("ACC-4: a verified primary is the user's address, public on GitHub or not", async () => {
  for (const [id, shown] of [[7, null], [8, "gh8@github.test"]] as const) {
    const email = `gh${id}@github.test`;
    assert.equal(await emailOf(await signedIn(await byGitHub(id, shown, [primary(email, true)]), email)), email);
  }
});

test("ACC-4: an unverified primary signs in with no address at all, public on GitHub or not", async () => {
  for (const [id, shown] of [[7, null], [8, "victim@github.test"]] as const) {
    const user = await signedIn(await byGitHub(id, shown, [primary("victim@github.test", false)]), `public: ${shown}`);
    assert.equal(await emailOf(user), null);
  }
  assert.deepEqual(await holders("victim@github.test"), []);
});

test("ACC-4: a verified second address doesn't vouch for the unverified primary", async () => {
  await signedIn(await byGitHub(7, "victim@github.test", [primary("victim@github.test", false), { email: "second@github.test", primary: false, verified: true }]), "a verified second address");
  assert.deepEqual(await holders("victim@github.test"), []);
});

test("ACC-4: an account with no address listed signs in without one", async () => {
  const user = await signedIn(await byGitHub(7, null, []), "an empty list");
  assert.equal(await emailOf(user), null);
});

test("ACC-4: when GitHub's list can't be read, its public address isn't taken as verified", async () => {
  await signedIn(await byGitHub(7, null, [primary("seven@github.test", true)]), "with the list"); // GitHub sign-in is open to anyone
  await byGitHub(8, "victim@github.test", undefined); // signed in without an address, or told to try again
  assert.deepEqual(await holders("victim@github.test"), []);
});

test("ACC-4: the unverified address's real owner, signing in by email, gets their own new account", async () => {
  const taker = await signedIn(await byGitHub(7, "victim@github.test", [primary("victim@github.test", false)]), "an unverified primary");
  const real = await byEmail("victim@github.test");
  assert.notEqual(real, taker);
  assert.deepEqual(await holders("victim@github.test"), [real]);
  assert.deepEqual((await sql`SELECT user_id FROM accounts`).map((r) => r.user_id), [taker]);
});

test("ACC-4: an unverified address that already has an account gives a GitHub account of its own, not that one", async () => {
  const real = await byEmail("victim@github.test");
  const taker = await signedIn(await byGitHub(7, "victim@github.test", [primary("victim@github.test", false)]), "an unverified primary");
  assert.notEqual(taker, real);
  assert.deepEqual(await holders("victim@github.test"), [real]);
});

// From R2.6's QA: the one account that must never be locked out. How it gets back in is the builder's choice; that its GitHub sign-in opens the owner's session is not.
test("ACC-5: the owner whose address first signed up by email still gets in by GitHub, open or closed; nobody else does", async () => {
  for (const open of ["1", ""]) {
    process.env.PORCH_OPEN = "1";
    await sql`DELETE FROM users`;
    await byEmail("owner@github.test");
    process.env.PORCH_OPEN = open;
    const stranger = await byGitHub(7, "owner@github.test", [primary("owner@github.test", true)]);
    assert.equal(stranger.session(), undefined, "a stranger with the owner's address got in");
    assert.match(stranger.location, open ? /\/login\?error=OAuthAccountNotLinked/ : /\/login\?error=AccessDenied/);
    assert.equal((await sql`SELECT 1 FROM accounts`).length, 0, "a stranger's accounts row");

    const owner = await byGitHub(4242, "owner@github.test", [primary("owner@github.test", true)]);
    assert.ok(owner.session(), `the owner is refused with PORCH_OPEN=${JSON.stringify(open)}: ${owner.location}`);
    assert.equal((await (await owner.send("/session")).json()).owner, true);
  }
});
