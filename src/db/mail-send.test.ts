// R2.3 (#62), MAIL-1: the one email file sends the words it is given, records what it sent, and never sends a second copy.
// The sender, src/lib/mail.ts (docs/app/local-proof.md: one file per service, `fetch` taken as an argument):
//   sendEmail({ to, kind, subject, text, profileId?, key? }, fetch) posts to `${PORCH_FAKES or Resend}/emails`;
//   with a profileId and key it records a sent_emails row (docs/app/data.md) and, for a key already sent, posts nothing.
// Each later story adds its own emails' words to this file's checks.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";
import { brand } from "../lib/brand.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_mail_send_${process.pid}`);
const sql = postgres(url, { onnotice: () => {} });
let mail: typeof import("../lib/mail.ts");
let profileId: number;

type Call = { url: string; body: Record<string, unknown> };
const recorder = (status = 200) => {
  const calls: Call[] = [];
  const fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input instanceof Request ? input.url : input), body: JSON.parse(String(init?.body ?? "{}")) });
    return new Response(JSON.stringify({ id: `email_${calls.length}` }), { status, headers: { "content-type": "application/json" } });
  }) as typeof globalThis.fetch;
  return { calls, fetch };
};

before(async () => {
  await recreate(url);
  migrate(url);
  process.env.DATABASE_URL = url;
  process.env.PORCH_FAKES ??= "http://127.0.0.1:3190";
  const [{ id }] = await sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    const [{ id }] = await tx`SELECT nextval(pg_get_serial_sequence('profiles', 'id'))::int AS id`;
    await tx`INSERT INTO handles (name, profile_id) VALUES ('mailsend', ${id})`;
    await tx`INSERT INTO profiles (id, handle, name, bio, portrait, portrait_alt, time_zone) VALUES (${id}, 'mailsend', 'Mail Send', '', '/me.jpg', 'Mail Send', 'UTC')`;
    return [{ id }];
  });
  profileId = id;
  mail = await import("../lib/mail.ts");
});
after(async () => {
  const { close } = await import("./client.ts");
  await close();
  await sql.end();
  await drop(url);
});

test("an email goes out once, to its address, with exactly the subject and words it was given", async () => {
  const { calls, fetch } = recorder();
  const words = "Open this to sign in: https://porch.test/login/x. It works for one hour, once. Didn't ask? Ignore this; nobody gets in without it.";
  await mail.sendEmail({ to: "maya@example.test", kind: "signin", subject: `Sign in to ${brand.name}`, text: words }, fetch);
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/emails$/);
  const to = calls[0].body.to;
  assert.deepEqual(Array.isArray(to) ? to : [to], ["maya@example.test"]);
  assert.equal(calls[0].body.subject, `Sign in to ${brand.name}`);
  assert.equal(calls[0].body.text, words);
});

test("the same email sent again for the same page and key goes out once, and is recorded once", async () => {
  const { calls, fetch } = recorder();
  const email = { to: "creator@example.test", kind: "renewal", subject: `Your ${brand.name} plan renews on 1 March for $29`, text: "Renewal words", profileId, key: "renewal:2027-03-01:30" };
  await mail.sendEmail(email, fetch);
  await mail.sendEmail(email, fetch);
  assert.equal(calls.length, 1, "a retried action sent a second copy");
  const rows = await sql`SELECT kind, sent_at FROM sent_emails WHERE profile_id = ${profileId} AND key = 'renewal:2027-03-01:30'`;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, "renewal");
  assert.ok(rows[0].sent_at, "sent_at is not recorded");
});

test("a job retried at the same moment, twice at once, still sends one copy", async () => {
  const { calls, fetch } = recorder();
  const email = { to: "creator@example.test", kind: "renewal", subject: "s", text: "t", profileId, key: "renewal:2027-03-01:7" };
  await Promise.all([mail.sendEmail(email, fetch), mail.sendEmail(email, fetch), mail.sendEmail(email, fetch)]);
  assert.equal(calls.length, 1);
  assert.equal((await sql`SELECT 1 FROM sent_emails WHERE profile_id = ${profileId} AND key = 'renewal:2027-03-01:7'`).length, 1);
});

test("a different key for the same page is its own email", async () => {
  const { calls, fetch } = recorder();
  await mail.sendEmail({ to: "creator@example.test", kind: "renewal", subject: "s", text: "t", profileId, key: "renewal:2028-03-01:30" }, fetch);
  assert.equal(calls.length, 1);
});

test("sign-in emails have no page and leave no row: their links must not sit in a table", async () => {
  const { fetch } = recorder();
  const before = (await sql`SELECT count(*)::int AS n FROM sent_emails`)[0].n;
  await mail.sendEmail({ to: "maya@example.test", kind: "signin", subject: `Sign in to ${brand.name}`, text: "Open this to sign in: https://porch.test/login/secret-token" }, fetch);
  assert.equal((await sql`SELECT count(*)::int AS n FROM sent_emails`)[0].n, before);
  const cols = (await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'sent_emails'`).map((c) => c.column_name);
  for (const c of ["profile_id", "key", "kind", "sent_at", "failed_at"]) assert.ok(cols.includes(c), `sent_emails.${c} is missing`);
  for (const c of ["text", "body", "html"]) assert.ok(!cols.includes(c), `sent_emails.${c} holds a body`);
});
