// R2.4 (#63), SYS-6: calls either side of midnight, or from clocks that disagree. Once a day is over, nothing brings its salt or counts back.
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_limit_days_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
const { close, underLimit } = await import("./index.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
beforeEach(async () => { await sql`DELETE FROM rate_limits`; });
after(async () => { await sql.end(); await close(); await drop(url); });

const late = new Date("2027-01-05T23:59:59Z"), next = new Date("2027-01-06T00:00:00Z");
const days = async () => (await sql`SELECT DISTINCT day::text FROM rate_limits`).map((r) => r.day);

test("a late call for yesterday counts under today, and leaves nothing of yesterday's", async () => {
  await underLimit("signin", "a@b.test", 1, "hour", late);
  assert.equal(await underLimit("signin", "a@b.test", 1, "hour", next), true);
  assert.equal(await underLimit("signin", "a@b.test", 1, "hour", late), false, "yesterday's count started again");
  assert.deepEqual(await days(), ["2027-01-06"]);
});

test("many calls from both days at once: none throws, and no more than each day's limit get through", async () => {
  for (let run = 0; run < 10; run++) {
    await sql`DELETE FROM rate_limits`;
    const said = await Promise.all(Array.from({ length: 40 }, (_, i) => underLimit("signin", "a@b.test", 5, "hour", i % 2 ? late : next)));
    assert.ok(said.filter(Boolean).length <= 10, `${said.filter(Boolean).length} got through`);
    assert.deepEqual(await days(), ["2027-01-06"]);
  }
});
