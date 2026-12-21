// #21: who may sign in, where they land, and that the password gate is gone. The GitHub round trip is src/db/auth.test.ts's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { hasSession } from "./session-cookie.ts";
import { isOwner, landing } from "./signin.ts";

const OWNER = "4242";
const withOwner = async (id: string | undefined, run: () => Promise<void>) => {
  const was = process.env.OWNER_GITHUB_ID;
  if (id === undefined) delete process.env.OWNER_GITHUB_ID; else process.env.OWNER_GITHUB_ID = id;
  try { await run(); } finally { if (was === undefined) delete process.env.OWNER_GITHUB_ID; else process.env.OWNER_GITHUB_ID = was; }
};

test("only the GitHub id equal to OWNER_GITHUB_ID is the owner; login and email don't count", () => withOwner(OWNER, async () => {
  assert.equal(isOwner("github", 4242), true);
  assert.equal(isOwner("github", "4242"), true);
  assert.equal(isOwner("github", 7), false);
  assert.equal(isOwner("github", undefined), false); // no id from GitHub
  assert.equal(isOwner("github", null), false);
  assert.equal(isOwner("google", 4242), false); // the same number from another provider is someone else
  assert.equal(isOwner(undefined, 4242), false);
}));

test("OWNER_GITHUB_ID unset or empty lets nobody in", async () => {
  for (const id of [undefined, "", " "]) await withOwner(id, async () => {
    assert.equal(isOwner("github", 4242), false, `OWNER_GITHUB_ID=${JSON.stringify(id)}`);
    assert.equal(isOwner("github", ""), false, `OWNER_GITHUB_ID=${JSON.stringify(id)}`);
  });
});

test("after sign-in the owner lands on next when it's under /admin, else on /admin/stats", () => {
  for (const next of ["/admin/stats", "/admin/stats?days=30", "/admin", "/admin/links/3"]) assert.equal(landing(next), next);
  // the other hosts name /admin/links, not the default, so dropping the host and keeping the path would still show here
  for (const next of [undefined, "", "/", "/login", "/administrator", "/admin/../login", "admin/links", "//evil.example", "//evil.example/admin/links",
    "/\\evil.example/admin/links", "https://evil.example/admin/links", "http://localhost:3100/admin/links", "javascript:alert(1)//admin",
    "/%2F%2Fevil.example/admin/links", "/\t/evil.example/admin/links", "/admin@evil.example"])
    assert.equal(landing(next), "/admin/stats", JSON.stringify(next));
});

// The proxy's whole test: Auth.js names the cookie authjs.session-token on http and __Secure-authjs.session-token on https
// (src/db/auth.test.ts reads both off the real round trip). Forgetting the https one would lock the owner out of production only.
test("the proxy takes either of Auth.js's session cookies, and an empty or other cookie as none", () => {
  const jar = (cookies: Record<string, string>) => ({ get: (name: string) => (name in cookies ? { value: cookies[name] } : undefined) });
  assert.equal(hasSession(jar({ "authjs.session-token": "t" })), true);
  assert.equal(hasSession(jar({ "__Secure-authjs.session-token": "t" })), true);
  for (const c of [{}, { "authjs.session-token": "" }, { "__Secure-authjs.session-token": "" }, { "authjs.csrf-token": "t" }, { "__Host-authjs.session-token": "t" }] as Record<string, string>[])
    assert.equal(hasSession(jar(c)), false, JSON.stringify(c));
});

// The password gate is gone, every trace of it (criterion 11). This file names it, so it's left out of the search.
test("the Basic-auth gate appears nowhere in src, e2e, tools or CI", () => {
  assert.equal(existsSync("src/lib/owner.ts"), false);
  const words = ["PORCH_STATS" + "_PASSWORD", "WWW-" + "Authenticate", "httpCred" + "entials", "lib/" + "owner"];
  for (const dir of ["src", "e2e", "tools", ".github"])
    for (const f of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
      const path = `${dir}/${f}`;
      if (path === "src/lib/signin.test.ts" || !/\.(m?[jt]sx?|ya?ml|json|sh|css)$/.test(f) || f.includes("node_modules")) continue;
      const src = readFileSync(path, "utf8");
      for (const w of words) assert.ok(!src.toLowerCase().includes(w.toLowerCase()), `${path} still says ${w}`); // setHTTPCredentials too
    }
});

// The proxy's promise of a second gate: each /admin page and route handler checks the owner itself, first thing, so a rewrite or a
// matcher slip that skips the proxy still gets nothing. e2e proves it for the stats page (a session cookie the proxy lets through but the
// database doesn't know); this reads the source, so a new page without the check fails before it has a test of its own.
// shortcut: a source check (function declarations and `export const GET|POST|… =` arrows; not `export { x as GET }` or a handler built by
// another function), until pages can be called as functions under node --test.
const exported = /export (?:default )?(?:async )?function \w+\(|export const (?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)\b/g;
const gated = /export (?:default )?(?:async )?function \w+\([^)]*\)[^{]*\{\s*if \(!\(await owner\(\)\)\)|export const (?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) = (?:async )?\([^)]*\)[^=]*=> \{\s*if \(!\(await owner\(\)\)\)/g;
const checked = (src: string) => { const n = src.match(exported)?.length ?? 0; return n >= 1 && (src.match(gated)?.length ?? 0) === n; };

test("the /admin source rule sees handlers written either way", () => {
  const fn = "export async function GET(req: Request) {\n  if (!(await owner())) return new Response(null, { status: 404 });\n  return Response.json(1);\n}\n";
  const arrow = "export const POST = async (req: Request) => {\n  if (!(await owner())) return new Response(null, { status: 404 });\n  return Response.json(1);\n};\n";
  assert.equal(checked(fn), true);
  assert.equal(checked(fn + arrow), true);
  assert.equal(checked(fn + "export const POST = async (req: Request) => Response.json(await everyHit());\n"), false);
  assert.equal(checked(fn + "export const DELETE = handler;\n"), false);
  assert.equal(checked(fn.replace("if (!(await owner())) return new Response(null, { status: 404 });\n  ", "")), false);
});

test("every page and route under /admin checks the owner itself before anything else", () => {
  const files = readdirSync("src/app/admin", { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)(page|route)\.[jt]sx?$/.test(f));
  assert.ok(files.length >= 1);
  for (const f of files) assert.ok(checked(readFileSync(`src/app/admin/${f}`, "utf8")), `src/app/admin/${f} doesn't check the owner first`);
});
