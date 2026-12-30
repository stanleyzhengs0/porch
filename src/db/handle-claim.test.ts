// R2.5 (#64): the rules of HAN-1, HAN-2 and HAN-3 hold where a handle is written, not only where it is typed. On a throwaway database.
// claimHandle(profileId, typed) in src/db/index.ts: gives the page that name (a row in handles) and returns undefined, or writes nothing
// and returns S7's words.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
process.env.SUPPORT_EMAIL = "help@support.test";
process.env.HANDLE_HASH_KEY ??= "k".repeat(32);
const { claimHandle, close } = await import("./index.ts");
const { makePage, end } = await import("./testing.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
after(async () => { await sql.end(); await end(); await close(); await drop(url); });

const page = (handle: string) => makePage({ handle, name: "Claimer", bio: "", time_zone: "UTC" });
const names = async (id: number) => (await sql`SELECT name FROM handles WHERE profile_id = ${id} ORDER BY name`).map((r) => r.name);

async function refuses(first: string, typed: string, words: string) {
  const id = await page(first);
  assert.equal(await claimHandle(id, typed), words);
  assert.deepEqual(await names(id), [first], `${typed} was written`);
}

test("HAN-1: a handle typed with capitals is stored lowercase", async () => {
  const id = await page("first-one");
  assert.equal(await claimHandle(id, "MiXed.Case"), undefined);
  assert.deepEqual(await names(id), ["first-one", "mixed.case"]);
});

test("HAN-1: a claim with wrong characters writes nothing", () =>
  refuses("first-two", "m\u0430ya", "Use letters, numbers, dots, dashes and underscores, starting and ending with a letter or number."));

test("HAN-1: a claim that is too long writes nothing", () => refuses("first-three", "m".repeat(31), "Use 3 to 30 characters."));

test("HAN-2: a claim of one of the app's addresses writes nothing", () =>
  refuses("first-four", "welcome", "welcome is taken. Try welcome-1 or add a word."));

test("HAN-3: a claim of a held name writes nothing", () =>
  refuses("first-five", "t1k-t0k", "t1k-t0k is held for its owner. If that's you, write to help@support.test."));
