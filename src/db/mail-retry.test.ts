// R2.3 (#62), MAIL-1: when Resend takes an email but its reply is lost, the retry carries the same Idempotency-Key, so Resend sends no second copy
// (https://resend.com/docs/dashboard/emails/idempotency-keys, kept 24 hours).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_mail_retry_${process.pid}`);
let api: typeof import("./index.ts"), mail: typeof import("../lib/mail.ts");
let profileId: number, sql: ReturnType<typeof postgres>;

before(async () => {
  await recreate(url);
  migrate(url);
  process.env.DATABASE_URL = url;
  sql = postgres(url, { onnotice: () => {} });
  profileId = await sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    const [{ id }] = await tx`SELECT nextval(pg_get_serial_sequence('profiles', 'id'))::int AS id`;
    await tx`INSERT INTO handles (name, profile_id) VALUES ('mailretry', ${id})`;
    await tx`INSERT INTO profiles (id, handle, name, bio, portrait, portrait_alt, time_zone) VALUES (${id}, 'mailretry', 'Mail Retry', '', '/me.jpg', 'Mail Retry', 'UTC')`;
    return id;
  });
  api = await import("./index.ts");
  mail = await import("../lib/mail.ts");
});
after(async () => { await api.close(); await sql.end(); await drop(url); });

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

test("a send cut off before it finished goes again once its hold runs out; one that went never does", async () => {
  let calls = 0;
  const fetch = (async () => (calls++, new Response("{}", { status: 200 }))) as typeof globalThis.fetch;
  const email = { to: "creator@example.test", kind: "renewal", subject: "s", text: "t", profileId, key: "renewal:2028-03-01:30" };
  await api.claimEmail(profileId, email.key, email.kind); // the process stopped here
  await mail.sendEmail(email, fetch);
  assert.equal(calls, 0, "another try may still be sending it");
  await sql`UPDATE sent_emails SET sent_at = sent_at - interval '1 hour', failed_at = failed_at - interval '1 hour' WHERE key = ${email.key}`;
  await mail.sendEmail(email, fetch);
  assert.equal(calls, 1, "the cut-off email was lost");
  await sql`UPDATE sent_emails SET sent_at = sent_at - interval '1 hour', failed_at = failed_at - interval '1 hour' WHERE key = ${email.key}`;
  await mail.sendEmail(email, fetch);
  assert.equal(calls, 1, "an email that went was sent again");
});

test("only a lasting bounce marks an address, whatever its case", async () => {
  process.env.RESEND_WEBHOOK_SECRET = "whsec_c2VjcmV0LXNlY3JldA==";
  await sql`INSERT INTO users (id, email) VALUES ('bounce-case', 'maya@example.test')`;
  const marked = async () => (await sql`SELECT email_bounced_at FROM users WHERE id = 'bounce-case'`)[0].email_bounced_at !== null;
  const bounce = (type: string) => {
    const body = JSON.stringify({ type: "email.bounced", data: { to: ["Maya@Example.TEST"], bounce: { type } } }), ts = String(Math.floor(Date.now() / 1000));
    const sig = createHmac("sha256", Buffer.from("secret-secret")).update(`msg_1.${ts}.${body}`).digest("base64");
    return mail.bounceEvent(body, new Headers({ "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": `v1,${sig}` }));
  };
  assert.equal(await bounce("Transient"), true);
  assert.equal(await marked(), false, "a full inbox for a day is not a dead address");
  assert.equal(await bounce("Permanent"), true);
  assert.equal(await marked(), true);
});
