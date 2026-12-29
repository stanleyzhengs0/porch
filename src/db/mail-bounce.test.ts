// R2.3 (#62), MAIL-3: a signed bounce marks the creator's address (users.email_bounced_at, docs/app/data.md); a forged one does nothing.
// src/lib/mail.ts exports bounceEvent(body: string, headers: Headers): Promise<boolean>, the check behind POST /api/email/events.
// Resend signs its webhooks the Svix way: svix-id, svix-timestamp, svix-signature "v1,{base64 HMAC-SHA256 of `${id}.${timestamp}.${body}`}",
// keyed with the base64 after "whsec_" in RESEND_WEBHOOK_SECRET.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";
import { brand } from "../lib/brand.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_mail_bounce_${process.pid}`);
const sql = postgres(url, { onnotice: () => {} });
const key = randomBytes(24);
const secret = `whsec_${key.toString("base64")}`;
let mail: typeof import("../lib/mail.ts");

before(async () => {
  await recreate(url);
  migrate(url);
  process.env.DATABASE_URL = url;
  process.env.RESEND_WEBHOOK_SECRET = secret;
  mail = await import("../lib/mail.ts");
});
after(async () => {
  const { close } = await import("./client.ts");
  await close();
  await sql.end();
  await drop(url);
});

const user = async () => {
  const id = randomUUID(), email = `${id.slice(0, 8)}@example.test`;
  await sql`INSERT INTO users (id, email) VALUES (${id}, ${email})`;
  return { id, email };
};
const bouncedAt = async (id: string) => (await sql`SELECT email_bounced_at FROM users WHERE id = ${id}`)[0].email_bounced_at;

const event = (to: string, type = "email.bounced") =>
  JSON.stringify({ type, created_at: new Date().toISOString(), data: { email_id: randomUUID(), from: `${brand.name} <hello@porch.test>`, to: [to], subject: `Sign in to ${brand.name}`, bounce: { type: "Permanent", message: "mailbox does not exist" } } });

const sign = (body: string, k: Buffer = key, timestamp = Math.floor(Date.now() / 1000)) => {
  const id = `msg_${randomUUID()}`;
  const sig = createHmac("sha256", k).update(`${id}.${timestamp}.${body}`).digest("base64");
  return new Headers({ "svix-id": id, "svix-timestamp": String(timestamp), "svix-signature": `v1,${sig}`, "content-type": "application/json" });
};

test("a signed bounce marks that creator's address as unreachable", async () => {
  const u = await user();
  const body = event(u.email);
  assert.equal(await mail.bounceEvent(body, sign(body)), true);
  assert.ok(await bouncedAt(u.id), "email_bounced_at is not set");
});

test("a bounce signed with another key does nothing", async () => {
  const u = await user();
  const body = event(u.email);
  assert.equal(await mail.bounceEvent(body, sign(body, randomBytes(24))), false);
  assert.equal(await bouncedAt(u.id), null);
});

test("a signed bounce whose body was changed after signing does nothing", async () => {
  const u = await user(), other = await user();
  const headers = sign(event(other.email));
  assert.equal(await mail.bounceEvent(event(u.email), headers), false);
  assert.equal(await bouncedAt(u.id), null);
  assert.equal(await bouncedAt(other.id), null);
});

test("a bounce with no signature, or an old signed one replayed, does nothing", async () => {
  const u = await user();
  const body = event(u.email);
  assert.equal(await mail.bounceEvent(body, new Headers({ "content-type": "application/json" })), false);
  assert.equal(await mail.bounceEvent(body, sign(body, key, Math.floor(Date.now() / 1000) - 3600)), false);
  assert.equal(await bouncedAt(u.id), null);
});

test("a signed event that isn't a bounce leaves the address alone", async () => {
  const u = await user();
  const body = event(u.email, "email.delivered");
  await mail.bounceEvent(body, sign(body));
  assert.equal(await bouncedAt(u.id), null);
});
