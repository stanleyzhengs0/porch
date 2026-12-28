// #22 criterion 9: every name the runbook (docs/deploy.md) uses exists in the code: its `npm run` scripts in package.json,
// its env names in .env.example (or read by the code or Auth.js), its routes under src/app. Criterion 7's build command too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../../", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), "utf8");
const doc = read("docs/deploy.md");
const scripts = JSON.parse(read("package.json")).scripts as Record<string, string>;
const example = read(".env.example");

// Every non-test file's text under a folder, for "is this name read anywhere": a name only a test mentions isn't in the code.
const texts = (dir: string): string => readdirSync(join(root, dir)).map((f) => {
  const p = join(dir, f);
  return statSync(join(root, p)).isDirectory() ? texts(p) : /\.(ts|tsx|js|mjs)$/.test(f) && !f.includes(".test.") ? read(p) : "";
}).join("\n");

// A route exists when src/app has its folders down to a page or route file, or a catch-all ([...x]) on the way.
function routeExists(path: string) {
  let dir = join(root, "src/app");
  for (const seg of path.split("/").filter(Boolean)) {
    const catchAll = readdirSync(dir).find((e) => e.startsWith("[..."));
    if (existsSync(join(dir, seg))) dir = join(dir, seg);
    else if (catchAll) return true;
    else return false;
  }
  return ["page.tsx", "route.ts"].some((f) => existsSync(join(dir, f)));
}

test("every `npm run` in the runbook is a package.json script", () => {
  const used = [...doc.matchAll(/npm run ([\w:-]+)/g)].map((m) => m[1]);
  assert.ok(used.length >= 3, "the runbook names its scripts");
  for (const s of used) assert.ok(scripts[s], `npm run ${s} isn't in package.json`);
});

test("every env name in the runbook is in .env.example, or read by the code or Auth.js", () => {
  const used = new Set([...doc.matchAll(/`([A-Z][A-Z0-9]*_[A-Z0-9_]+)/g)].map((m) => m[1]));
  for (const name of ["DATABASE_URL", "AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "OWNER_GITHUB_ID", "PORCH_URL", "AUTH_TRUST_HOST"])
    assert.ok(used.has(name), `the runbook doesn't give ${name}`);
  const code = texts("src") + texts("node_modules/@auth/core/lib");
  for (const name of used) assert.ok(new RegExp(`^${name}=`, "m").test(example) || new RegExp(`\\b${name}\\b`).test(code), `${name} is in neither .env.example nor the code`);
});

test("every route in the runbook exists", () => {
  const used = new Set([...doc.matchAll(/`(\/[a-z][\w/-]*)`/g)].map((m) => m[1]));
  for (const r of ["/api/health", "/admin/stats", "/api/auth/callback/github"]) assert.ok(used.has(r), `the runbook doesn't give ${r}`);
  for (const r of used) assert.ok(routeExists(r), `${r} has no page or route in src/app`);
});

test("the route walk finds pages, routes and catch-alls, and refuses what isn't there", () => {
  for (const r of ["/admin/stats", "/login", "/api/hit", "/api/auth/callback/github"]) assert.ok(routeExists(r), r);
  for (const r of ["/admin/nope", "/api/nope", "/admin"]) assert.equal(routeExists(r), false, r);
});

test("Vercel migrates before it builds, so a deploy whose migration fails is never built or served", () => {
  assert.equal(JSON.parse(read("vercel.json")).buildCommand, "npm run db:migrate && next build");
});
