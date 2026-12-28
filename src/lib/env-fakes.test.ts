// SYS-9: a production server refuses to start with a stand-in switched on (PORCH_FAKES) or a key missing; the check names each, never a value.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { envNames, envProblems } from "./env.ts";

const good = {
  DATABASE_URL: "postgres://localhost:5432/porch", AUTH_SECRET: "s".repeat(32), AUTH_GITHUB_ID: "id", AUTH_GITHUB_SECRET: "gh-secret-value",
  OWNER_GITHUB_ID: "98123906", PORCH_URL: "https://porch.test",
};
const fakes = "http://127.0.0.1:4987/fake-secret-path";

test("in production, PORCH_FAKES switched on is named, and its value is not", () => {
  const out = envProblems({ ...good, VERCEL_ENV: "production", PORCH_FAKES: fakes });
  assert.ok(out.includes("PORCH_FAKES"), out.join(", "));
  for (const v of ["127.0.0.1", "4987", "fake-secret-path"]) assert.ok(!out.join(", ").includes(v), v);
});

test("off production, PORCH_FAKES is allowed", () => {
  assert.ok(!envProblems({ ...good, PORCH_FAKES: fakes }).includes("PORCH_FAKES"));
  assert.ok(!envProblems({ ...good, VERCEL_ENV: "preview", PORCH_FAKES: fakes }).includes("PORCH_FAKES"));
  assert.ok(!envProblems({ ...good, VERCEL_ENV: "production" }).includes("PORCH_FAKES"));
});

test("in production, each key the check reads is named when missing", () => {
  const all = Object.fromEntries(envNames.map((n) => [n, "set"]));
  for (const name of envNames) assert.ok(envProblems({ ...all, ...good, VERCEL_ENV: "production", [name]: undefined }).includes(name), name);
});

test("a production server with PORCH_FAKES on refuses to start, naming it and printing no value", () => {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `import { exitOnBadEnv } from ${JSON.stringify(new URL("./env.ts", import.meta.url).href)}; exitOnBadEnv();`], {
    env: { PATH: process.env.PATH, ...good, VERCEL_ENV: "production", NODE_ENV: "production", PORCH_FAKES: fakes },
    encoding: "utf8",
  });
  assert.notEqual(r.status, 0, "it started");
  const said = r.stdout + r.stderr;
  assert.match(said, /PORCH_FAKES/);
  for (const v of ["127.0.0.1", "4987", "fake-secret-path", "gh-secret-value", "s".repeat(32)]) assert.ok(!said.includes(v), v);
});
