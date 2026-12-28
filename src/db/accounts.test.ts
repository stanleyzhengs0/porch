// R2.1 (#60), SYS-1: accounts own pages, and the isolation test grows to match.
// The schema R2.1 adds (docs/app/data.md): profiles.user_id, the handles table, hits.link_id in place of hits.link.
// Then src/db/isolation.test.ts, run as it stands, must pass on the new exports and tables, and must still fail an
// uncovered export by its name.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, rmSync, appendFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const root = resolve(import.meta.dirname, "../..");
const url = withDatabase(process.env.DATABASE_URL!, `porch_accounts_${process.pid}`);
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
after(async () => { await sql.end(); await drop(url); });

const columns = async (table: string) =>
  Object.fromEntries((await sql`SELECT column_name, data_type, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${table}`).map((c) => [c.column_name, c]));

const runIsolation = (cwd: string, file: string) =>
  spawnSync(process.execPath, ["--test", file], { cwd, env: { ...process.env }, encoding: "utf8", timeout: 300_000 });

test("profiles have a user_id that references users, unique", async () => {
  const cols = await columns("profiles");
  assert.ok(cols.user_id, "profiles.user_id is missing");
  const fk = await sql`SELECT ccu.table_name FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
    WHERE tc.table_name = 'profiles' AND tc.constraint_type = 'FOREIGN KEY' AND kcu.column_name = 'user_id'`;
  assert.deepEqual(fk.map((r) => r.table_name), ["users"], "profiles.user_id references users");
  const unique = await sql`SELECT 1 FROM pg_indexes WHERE tablename = 'profiles' AND indexdef ILIKE '%UNIQUE%' AND indexdef ILIKE '%(user_id)%'`;
  assert.ok(unique.length, "profiles.user_id is unique");
});

test("a handles table holds every name a page has, keyed by name, with its profile_id", async () => {
  const cols = await columns("handles");
  for (const c of ["name", "profile_id", "created_at"]) assert.ok(cols[c], `handles.${c} is missing`);
  const pk = await sql`SELECT kcu.column_name FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
    WHERE tc.table_name = 'handles' AND tc.constraint_type = 'PRIMARY KEY'`;
  assert.deepEqual(pk.map((r) => r.column_name), ["name"]);
  assert.equal(cols.profile_id.is_nullable, "NO", "every row about a page has a non-null profile_id");
});

test("hits name their link by link_id, an integer referencing links; the text link column is gone", async () => {
  const cols = await columns("hits");
  assert.ok(cols.link_id, "hits.link_id is missing");
  assert.equal(cols.link_id.data_type, "integer");
  assert.equal(cols.link, undefined, "hits.link (text) is still there");
  const fk = await sql`SELECT ccu.table_name FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
    WHERE tc.table_name = 'hits' AND tc.constraint_type = 'FOREIGN KEY' AND kcu.column_name = 'link_id'`;
  assert.deepEqual(fk.map((r) => r.table_name), ["links"]);
});

test("the isolation test names every table with a profile_id", async () => {
  const owned = (await sql`SELECT DISTINCT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'profile_id' ORDER BY 1`).map((r) => r.table_name as string);
  assert.ok(owned.includes("handles"), "handles has a profile_id");
  const source = readFileSync(join(root, "src/db/isolation.test.ts"), "utf8");
  for (const t of owned) assert.match(source, new RegExp(`\\b${t}\\b`), `src/db/isolation.test.ts never names ${t}`);
});

test("profileByHandle is exported and exempt from isolation with its reason", async () => {
  const api = await import("./index.ts");
  assert.equal(typeof (api as Record<string, unknown>).profileByHandle, "function", "src/db exports no profileByHandle");
  const source = readFileSync(join(root, "src/db/isolation.test.ts"), "utf8");
  const exempt = source.slice(source.indexOf("const exempt"), source.indexOf("};", source.indexOf("const exempt")));
  assert.match(exempt, /profileByHandle\s*:\s*["'`][^"'`]{10,}/, "profileByHandle isn't in the isolation test's exempt list with a reason");
});

test("the isolation test passes on every src/db export as it stands", () => {
  const r = runIsolation(root, "src/db/isolation.test.ts");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /every src\/db export has an isolation case/);
});

test("an export with no isolation case fails the isolation test by name", () => {
  const probe = join(root, `.isolation-probe-${process.pid}`);
  try {
    cpSync(join(root, "src"), join(probe, "src"), { recursive: true });
    appendFileSync(join(probe, "src/db/index.ts"), "\nexport async function probeUncoveredExport(profileId: number) { return profileId; }\n");
    // cwd stays the repo root so drizzle.config.ts and node_modules resolve as usual
    const r = runIsolation(root, join(probe, "src/db/isolation.test.ts"));
    assert.notEqual(r.status, 0, "the isolation test passed with an uncovered export");
    assert.match(r.stdout + r.stderr, /probeUncoveredExport has no isolation case/);
  } finally {
    rmSync(probe, { recursive: true, force: true });
  }
});
