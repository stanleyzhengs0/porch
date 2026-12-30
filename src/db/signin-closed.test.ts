// R2.6 (#65), ACC-8: sign-up is closed until PORCH_OPEN is set. Real sign-ins through Auth.js's own core and src/lib/signin.ts's config, on a
// throwaway database, by GitHub and by email link. GitHub is answered here; the email provider's link is caught instead of sent.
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
beforeEach(async () => { delete process.env.PORCH_OPEN; await sql`DELETE FROM users`; });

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

// Asks for a link; undefined when none was sent.
async function askLink(email: string) {
  const provider = providersOf(authConfig()).find((p) => p.type === "email");
  assert.ok(provider, "authConfig() has no email provider");
  const b = browser();
  await b.send(`/signin/${provider.options?.id ?? provider.id}`, { csrfToken: await b.csrf(), email });
  return b.caught.link;
}
// Uses it, as S6's button does; the session it gave, if any.
async function useLink(link: string | undefined) {
  if (!link) return undefined;
  const b = browser();
  await b.send(link.slice(`${origin}/api/auth`.length));
  return b.session();
}

async function byGitHub(id: number, email: string) {
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const at = input instanceof Request ? input.url : String(input);
    if (at.startsWith("https://github.com/login/oauth/access_token")) return Response.json({ access_token: "gho_test", token_type: "bearer", scope: "read:user,user:email" });
    if (at === "https://api.github.com/user") return Response.json({ id, login: `gh${id}`, name: `gh${id}`, avatar_url: null, email });
    if (at === "https://api.github.com/user/emails") return Response.json([{ email, primary: true, verified: true, visibility: "public" }]);
    throw new Error(`the test tried to reach ${at}`);
  }) as typeof fetch;
  try {
    const b = browser();
    const authorize = new URL((await b.send("/signin/github", { csrfToken: await b.csrf() })).headers.get("location")!);
    await b.send(`/callback/github?code=test-code&state=${authorize.searchParams.get("state")}`);
    return b.session();
  } finally {
    globalThis.fetch = real;
  }
}

const emails = async () => (await sql`SELECT email FROM users ORDER BY email`).map((r) => r.email);
const userOf = async (token: string) => (await sql`SELECT user_id FROM sessions WHERE session_token = ${token}`)[0]?.user_id;

test("ACC-8: PORCH_OPEN unset, an unknown email or GitHub account gets no session and no user row", async () => {
  assert.equal(await useLink(await askLink("stranger@login.test")), undefined);
  assert.deepEqual(await emails(), [], "the unknown email");
  assert.equal(await byGitHub(7, "seven@login.test"), undefined);
  assert.deepEqual(await emails(), [], "the unknown GitHub account");
});

test("ACC-8: PORCH_OPEN set, the same unknown email gets its account", async () => {
  process.env.PORCH_OPEN = "1";
  const token = await useLink(await askLink("stranger@login.test"));
  assert.ok(token, "no session");
  assert.deepEqual(await emails(), ["stranger@login.test"]);
});

test("ACC-8: a link asked for while open makes no account once sign-up is closed again", async () => {
  process.env.PORCH_OPEN = "1";
  const link = await askLink("late@login.test");
  assert.ok(link, "no link while open");
  delete process.env.PORCH_OPEN;
  assert.equal(await useLink(link), undefined);
  assert.deepEqual(await emails(), []);
});

test("ACC-8: PORCH_OPEN unset, the owner still gets in, by GitHub and by a link to that account's email", async () => {
  const github = await byGitHub(4242, "owner@login.test");
  assert.ok(github, "no session by GitHub");
  const email = await useLink(await askLink("owner@login.test"));
  assert.ok(email, "no session by email link");
  assert.equal(await userOf(email), await userOf(github));
  assert.deepEqual(await emails(), ["owner@login.test"]);
});
