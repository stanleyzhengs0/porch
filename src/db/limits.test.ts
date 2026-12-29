// R2.4 (#63): the limiter every public form uses (SYS-6), on a throwaway database.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
const { close, underLimit } = await import("./index.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
beforeEach(async () => { await sql`DELETE FROM rate_limits`; });
after(async () => { await sql.end(); await close(); await drop(url); });

const at = (time: string) => new Date(`2027-01-05T${time}Z`);

test("the 6th in an hour is refused, whatever the address's case; the next hour starts again", async () => {
  for (const ok of [true, true, true, true, true, false]) assert.equal(await underLimit("signin", "a@b.test", 5, "hour", at("10:00:00")), ok);
  assert.equal(await underLimit("signin", " A@B.test", 5, "hour", at("10:59:59")), false);
  assert.equal(await underLimit("signin", "a@b.test", 5, "hour", at("11:00:00")), true);
});

test("a day's limit holds from hour to hour and ends with the day", async () => {
  assert.equal(await underLimit("report", "192.0.2.1", 1, "day", at("00:00:00")), true);
  assert.equal(await underLimit("report", "192.0.2.1", 1, "day", at("23:59:59")), false);
  assert.equal(await underLimit("report", "192.0.2.1", 1, "day", new Date("2027-01-06T00:00:00Z")), true);
});

test("each sender and each form is counted alone", async () => {
  for (const [what, who] of [["report", "192.0.2.1"], ["report", "192.0.2.2"], ["signin", "192.0.2.1"]])
    assert.equal(await underLimit(what, who, 1, "day", at("10:00:00")), true, `${what} ${who}`);
});

test("tries at the same moment, the day's first included, are all counted under one salt", async () => {
  const said = await Promise.all(Array.from({ length: 12 }, () => underLimit("signin", "a@b.test", 5, "hour", at("10:00:00"))));
  assert.equal(said.filter(Boolean).length, 5);
});

test("the sender is kept only as a hash, and the day's salt and rows go the next day", async () => {
  const rows = () => sql`SELECT day::text, key, salt FROM rate_limits ORDER BY key`;
  await underLimit("report", "192.0.2.1", 5, "day", at("10:00:00"));
  const was = await rows();
  assert.equal(was.length, 2);
  assert.ok(!JSON.stringify(was).includes("192.0.2.1"));
  await underLimit("report", "192.0.2.1", 5, "day", new Date("2027-01-06T10:00:00Z"));
  const is = await rows();
  assert.deepEqual(is.map((r) => r.day), ["2027-01-06", "2027-01-06"]);
  assert.ok(!is.some((r) => was.some((w) => w.key !== "salt" && w.key === r.key)), "a new salt, so a new hash");
});
