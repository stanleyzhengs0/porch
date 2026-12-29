// R2.3 (#62), MAIL-1: when Resend takes an email but its reply is lost, the retry carries the same Idempotency-Key, so Resend sends no second copy
// (https://resend.com/docs/dashboard/emails/idempotency-keys, kept 24 hours).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_mail_retry_${process.pid}`);
let api: typeof import("./index.ts"), mail: typeof import("../lib/mail.ts");
let profileId: number;

before(async () => {
  await recreate(url);
  migrate(url);
  process.env.DATABASE_URL = url;
  const sql = postgres(url, { onnotice: () => {} });
  profileId = await sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    const [{ id }] = await tx`SELECT nextval(pg_get_serial_sequence('profiles', 'id'))::int AS id`;
    await tx`INSERT INTO handles (name, profile_id) VALUES ('mailretry', ${id})`;
    await tx`INSERT INTO profiles (id, handle, name, bio, portrait, portrait_alt, time_zone) VALUES (${id}, 'mailretry', 'Mail Retry', '', '/me.jpg', 'Mail Retry', 'UTC')`;
    return id;
  });
  await sql.end();
  api = await import("./index.ts");
  mail = await import("../lib/mail.ts");
});
after(async () => { await api.close(); await drop(url); });

test("a retry after a lost reply repeats the first try's key; another email has its own", async () => {
  const keys: (string | null)[] = [];
  let lost = true;
  const fetch = (async (_: unknown, init?: RequestInit) => {
    keys.push(new Headers(init?.headers).get("idempotency-key"));
    if (lost) throw new TypeError("fetch failed"); // taken by Resend, the reply never arrives
    return new Response("{}", { status: 200 });
  }) as typeof globalThis.fetch;
  const email = { to: "creator@example.test", kind: "renewal", subject: "s", text: "t", profileId, key: "renewal:2027-03-01:30" };
  await assert.rejects(mail.sendEmail(email, fetch));
  lost = false;
  await mail.sendEmail(email, fetch);
  await mail.sendEmail({ ...email, key: "renewal:2027-03-01:7" }, fetch);
  assert.ok(keys[0], "no Idempotency-Key was sent");
  assert.equal(keys[1], keys[0]);
  assert.notEqual(keys[2], keys[0]);
});
