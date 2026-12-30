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

test("a server frozen while it holds the limiter makes the next call fail in seconds, not wait", async () => {
  const frozen = await sql.reserve();
  try {
    await frozen`SELECT pg_advisory_lock(hashtext('rate_limits'))`;
    const t = Date.now();
    await assert.rejects(underLimit("signin", "a@b.test", 5, "hour"));
    assert.ok(Date.now() - t < 5000, "waited too long");
  } finally { await frozen`SELECT pg_advisory_unlock_all()`; frozen.release(); }
  assert.equal(await underLimit("signin", "a@b.test", 5, "hour"), true);
});

test("the day and hour are the database's, not this server's", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2099-01-01T00:00:00Z") });
  try { await underLimit("signin", "a@b.test", 5, "hour"); } finally { t.mock.timers.reset(); }
  const [{ today }] = await sql`SELECT (now() AT TIME ZONE 'UTC')::date::text AS today`;
  assert.deepEqual(await days(), [today]);
});
