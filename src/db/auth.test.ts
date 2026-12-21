// #21: the whole GitHub sign-in through Auth.js's own core and src/lib/signin.ts's config, on a throwaway database. GitHub's two
// endpoints are answered here, so the test never leaves the machine.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { Auth, setEnvDefaults } from "@auth/core";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
Object.assign(process.env, { AUTH_SECRET: "test-secret-test-secret-test-secret", AUTH_GITHUB_ID: "test-id", AUTH_GITHUB_SECRET: "test-secret" });
const { authConfig } = await import("../lib/signin.ts");
const { close } = await import("./index.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
after(async () => { await sql.end(); await close(); await drop(url); });

const OWNER = "4242";
const withOwner = async (id: string | undefined, run: () => Promise<void>) => {
  const was = process.env.OWNER_GITHUB_ID;
  if (id === undefined) delete process.env.OWNER_GITHUB_ID; else process.env.OWNER_GITHUB_ID = id;
  try { await run(); } finally { if (was === undefined) delete process.env.OWNER_GITHUB_ID; else process.env.OWNER_GITHUB_ID = was; }
};

// The round trip as a browser makes it: the CSRF token, the POST that sends us to GitHub, GitHub's redirect back with a code.
// The token and user endpoints are answered from here; anything else is a network call, and fails the test.
type GitHubUser = { id?: number; login: string; email: string };
async function signInAs(user: GitHubUser, origin = "http://localhost:3999") {
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const at = input instanceof Request ? input.url : String(input);
    if (at.startsWith("https://github.com/login/oauth/access_token")) return Response.json({ access_token: "gho_test", token_type: "bearer", scope: "read:user,user:email" });
    if (at === "https://api.github.com/user") return Response.json({ name: user.login, avatar_url: null, ...user });
    throw new Error(`the test tried to reach ${at}`);
  }) as typeof fetch;
  const jar = new Map<string, string>();
  const send = async (path: string, init: RequestInit = {}) => {
    const config = authConfig();
    setEnvDefaults(process.env, config); // what NextAuth() does with the same config
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await Auth(new Request(`${origin}/api/auth${path}`, { ...init, headers: { ...init.headers as Record<string, string>, cookie } }), config);
    for (const c of res.headers.getSetCookie()) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    return res;
  };
  try {
    const { csrfToken } = await (await send("/csrf")).json();
    const toGitHub = await send("/signin/github", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken }) });
    const authorize = new URL(toGitHub.headers.get("location")!);
    assert.equal(authorize.origin + authorize.pathname, "https://github.com/login/oauth/authorize");
    const back = await send(`/callback/github?code=test-code&state=${authorize.searchParams.get("state")}`);
    return { location: back.headers.get("location"), cookies: back.headers.getSetCookie() };
  } finally {
    globalThis.fetch = real;
  }
}
const rows = async () => (await sql`SELECT (SELECT count(*) FROM users)::int AS users, (SELECT count(*) FROM accounts)::int AS accounts, (SELECT count(*) FROM sessions)::int AS sessions`)[0];
const session = (cookies: string[]) => cookies.find((c) => /^(__Secure-)?authjs\.session-token=[^;]/.test(c));

test("another GitHub account, even with the owner's login and email, lands on /login?error=AccessDenied with no cookie and no rows", () => withOwner(OWNER, async () => {
  const before = await rows();
  const { location, cookies } = await signInAs({ id: 7, login: "stanleyzhengs0", email: "owner@example.com" });
  assert.equal(new URL(location!).pathname + new URL(location!).search, "/login?error=AccessDenied");
  assert.equal(session(cookies), undefined);
  assert.deepEqual(await rows(), before);
  assert.deepEqual(await rows(), { users: 0, accounts: 0, sessions: 0 });
}));

test("OWNER_GITHUB_ID unset refuses even the owner's id, writing nothing", () => withOwner(undefined, async () => {
  const { location, cookies } = await signInAs({ id: 4242, login: "stanleyzhengs0", email: "owner@example.com" });
  assert.equal(new URL(location!).search, "?error=AccessDenied");
  assert.equal(session(cookies), undefined);
  assert.deepEqual(await rows(), { users: 0, accounts: 0, sessions: 0 });
}));

test("the owner gets a database session; its cookie is HttpOnly, SameSite=Lax, and Secure outside localhost", () => withOwner(OWNER, async () => {
  const local = await signInAs({ id: 4242, login: "renamed-since", email: "new@example.com" });
  const cookie = session(local.cookies)!;
  assert.ok(cookie, `no session cookie in ${local.cookies}`);
  assert.match(cookie, /; HttpOnly/i);
  assert.match(cookie, /; SameSite=Lax/i);
  assert.doesNotMatch(cookie, /; Secure/i); // http://localhost: a Secure cookie would never come back
  const token = cookie.split(";")[0].split("=")[1];
  const [row] = await sql`SELECT a.provider, a.provider_account_id FROM sessions s JOIN accounts a ON a.user_id = s.user_id WHERE s.session_token = ${token}`;
  assert.deepEqual({ ...row }, { provider: "github", provider_account_id: "4242" });

  const live = await signInAs({ id: 4242, login: "renamed-since", email: "new@example.com" }, "https://porch.example");
  const secure = session(live.cookies)!;
  assert.match(secure, /^__Secure-authjs\.session-token=/);
  assert.match(secure, /; Secure/i);
  assert.match(secure, /; HttpOnly/i);
  assert.match(secure, /; SameSite=Lax/i);
  assert.deepEqual(await rows(), { users: 1, accounts: 1, sessions: 2 }); // the second sign-in found the same user
}));

