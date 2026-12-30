// #22 criteria 1 and 2: .env.example names exactly what the env check reads, and the check names each bad variable, never its value.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { envNames, envProblems } from "./env.ts";

const good = {
  DATABASE_URL: "postgres://localhost:5432/porch", AUTH_SECRET: "s".repeat(32), AUTH_GITHUB_ID: "id", AUTH_GITHUB_SECRET: "gh-secret-value",
  OWNER_GITHUB_ID: "98123906", PORCH_URL: "https://porch.test",
  RESEND_API_KEY: "re_key", RESEND_WEBHOOK_SECRET: "whsec_c2VjcmV0", SUPPORT_EMAIL: "help@support.test", HANDLE_HASH_KEY: "k".repeat(32), PORCH_OPEN: "1", POSTAL_ADDRESS: "1 Test Street",
};

test(".env.example lists every variable the check reads, each with a one-line comment above it and no value", () => {
  const lines = readFileSync(new URL("../../.env.example", import.meta.url), "utf8").split("\n");
  const named = lines.flatMap((l, i) => {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(l);
    if (!m) return [];
    assert.equal(m[2], "", `${m[1]} has a value in .env.example`);
    assert.match(lines[i - 1] ?? "", /^# \S/, `${m[1]} has no comment on the line above`);
    return [m[1]];
  });
  assert.deepEqual(named.sort(), [...envNames].sort());
  assert.deepEqual([...envNames].sort(), ["AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "AUTH_SECRET", "DATABASE_URL", "HANDLE_HASH_KEY", "OWNER_GITHUB_ID", "PORCH_OPEN", "PORCH_URL", "POSTAL_ADDRESS", "RESEND_API_KEY", "RESEND_WEBHOOK_SECRET", "SUPPORT_EMAIL"]);
});

test("a full, well-formed env passes, on Vercel's production too", () => {
  assert.deepEqual(envProblems(good), []);
  assert.deepEqual(envProblems({ ...good, VERCEL_ENV: "production" }), []);
  assert.deepEqual(envProblems({ ...good, DATABASE_URL: "postgresql://u:p@ep-x.neon.tech/porch?sslmode=require" }), []);
});

test("each missing variable is named", () => {
  for (const name of envNames.filter((n) => n !== "PORCH_URL" && !n.startsWith("RESEND_") && n !== "SUPPORT_EMAIL" && n !== "HANDLE_HASH_KEY" && n !== "PORCH_OPEN" && n !== "POSTAL_ADDRESS")) {
    assert.deepEqual(envProblems({ ...good, [name]: undefined }), [name], `${name} unset`);
    assert.deepEqual(envProblems({ ...good, [name]: "  " }), [name], `${name} blank`);
  }
  assert.deepEqual(envProblems({}), ["DATABASE_URL", "AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "OWNER_GITHUB_ID"]);
});

test("each malformed variable is named", () => {
  for (const url of ["mysql://localhost/porch", "localhost:5432/porch", "https://ep-x.neon.tech", "postgres//x"])
    assert.deepEqual(envProblems({ ...good, DATABASE_URL: url }), ["DATABASE_URL"], url);
  for (const id of ["stanleyzhengs0", "98123906x", "-1", "1.5"]) assert.deepEqual(envProblems({ ...good, OWNER_GITHUB_ID: id }), ["OWNER_GITHUB_ID"], id);
  assert.deepEqual(envProblems({ ...good, AUTH_SECRET: "s".repeat(31) }), ["AUTH_SECRET"]);
});

test("PORCH_URL must be an https:// URL in production, and may be unset elsewhere", () => {
  const prod = { ...good, VERCEL_ENV: "production" };
  for (const url of [undefined, "", "http://porch.test", "porch.test", "https://"]) assert.deepEqual(envProblems({ ...prod, PORCH_URL: url }), ["PORCH_URL"], String(url));
  assert.deepEqual(envProblems({ ...good, PORCH_URL: undefined }), []);
  assert.deepEqual(envProblems({ ...good, VERCEL_ENV: "preview", PORCH_URL: undefined }), []);
  assert.deepEqual(envProblems({ ...good, PORCH_URL: "not a url" }), ["PORCH_URL"]); // set, it must still be a URL
});

test("the problems are names only: no value ever appears in them", () => {
  const bad = { DATABASE_URL: "mysql://root:hunter2@db/porch", AUTH_SECRET: "short-secret", AUTH_GITHUB_ID: "", OWNER_GITHUB_ID: "owner-login", PORCH_URL: "http://leak.test", VERCEL_ENV: "production" };
  const out = envProblems(bad).join(", ");
  assert.equal(out, "DATABASE_URL, AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, OWNER_GITHUB_ID, PORCH_URL, RESEND_API_KEY, RESEND_WEBHOOK_SECRET, SUPPORT_EMAIL, HANDLE_HASH_KEY, PORCH_OPEN, POSTAL_ADDRESS");
  for (const v of ["hunter2", "short-secret", "owner-login", "leak.test", "mysql"]) assert.ok(!out.includes(v), v);
});
