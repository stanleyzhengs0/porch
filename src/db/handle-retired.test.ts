// R2.5 (#64): a retired name (a deleted account's, kept only as a keyed hash) can't be claimed, in the same words as a taken one. On a throwaway database.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
process.env.HANDLE_HASH_KEY = "k".repeat(32);
const { claimHandle, close } = await import("./index.ts");
const { makePage, end } = await import("./testing.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
after(async () => { await sql.end(); await end(); await close(); await drop(url); });

const hash = (name: string) => createHmac("sha256", "k".repeat(32)).update(name).digest("hex");
const page = (handle: string) => makePage({ handle, name: "Claimer", bio: "", time_zone: "UTC" });
const owners = async (name: string) => (await sql`SELECT profile_id FROM handles WHERE name = ${name}`).map((r) => r.profile_id);

test("a retired name is taken, whatever its capitals, and the claim writes nothing", async () => {
  await sql`INSERT INTO retired_handles (hash) VALUES (${hash("gone.away")})`;
  assert.equal(await claimHandle(await page("retired-one"), "Gone.Away"), "gone.away is taken. Try gone.away-1 or add a word.");
  assert.deepEqual(await owners("gone.away"), []);
});

test("a claim made while the name's account is being deleted waits, then finds it retired", { timeout: 10_000 }, async () => {
  await page("leaving");
  const claimer = await page("retired-two");
  let claim: Promise<string | undefined>;
  await sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    await tx`INSERT INTO retired_handles (hash) VALUES (${hash("leaving")})`;
    await tx`DELETE FROM handles WHERE name = 'leaving'`;
    await tx`DELETE FROM profiles WHERE handle = 'leaving'`;
    claim = claimHandle(claimer, "leaving");
    // until the claim is waiting on this transaction
    while (!(await sql`SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`).length) await new Promise((r) => setTimeout(r, 10));
  });
  assert.equal(await claim!, "leaving is taken. Try leaving-1 or add a word.");
  assert.deepEqual(await owners("leaving"), []);
});
