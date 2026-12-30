// R2.5 (#64), HAN-4: two people can't get one handle. On a throwaway database. claimHandle: see handle-claim.test.ts.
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

// 20 pages, each with a name of its own, claim `name` at once, each typing it its own way.
async function race(name: string, typed: (i: number) => string) {
  const ids: number[] = [];
  for (let i = 0; i < 20; i++) ids.push(await makePage({ handle: `${name}-was-${i}`, name: "Racer", bio: "", time_zone: "UTC" }));
  const said = await Promise.all(ids.map((id, i) => claimHandle(id, typed(i))));
  const winners = ids.filter((_, i) => said[i] === undefined);
  assert.equal(winners.length, 1, "one wins");
  for (const words of said.filter((w) => w !== undefined)) assert.equal(words.toLowerCase(), `someone just took ${name}. try another.`);
  const rows = await sql`SELECT name, profile_id FROM handles WHERE lower(name) = ${name}`;
  assert.deepEqual(rows.map((r) => ({ ...r })), [{ name, profile_id: winners[0] }], "the name is the winner's, once");
  const kept = await sql`SELECT count(*)::int AS n FROM handles WHERE name LIKE ${name + "-was-%"}`;
  assert.equal(kept[0].n, 20, "everyone keeps the name they had");
  return said;
}

test("HAN-4: 20 claims at once: one wins, the rest see \"Someone just took\"", async () => {
  const said = await race("wanted", () => "wanted");
  assert.equal(said.filter((w) => w === "Someone just took wanted. Try another.").length, 19);
});

test("HAN-4: 20 claims at once that differ only in capitals are the same name", async () => {
  await race("sought", (i) => (i % 2 ? "Sought" : "SOUGHT"));
});
