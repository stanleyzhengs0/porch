// R2.3 (#62), MAIL-2: no email tracks its reader. What src/lib/mail.ts posts holds no remote image and every link exactly as written.
// sendEmail({ to, kind, subject, text }, fetch), as in src/db/mail-send.test.ts.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";
import { brand } from "../lib/brand.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_mail_tracking_${process.pid}`);
let mail: typeof import("../lib/mail.ts");

before(async () => {
  await recreate(url);
  migrate(url);
  process.env.DATABASE_URL = url;
  process.env.PORCH_FAKES ??= "http://127.0.0.1:3190";
  mail = await import("../lib/mail.ts");
});
after(async () => {
  const { close } = await import("./client.ts");
  await close();
  await drop(url);
});

const links = ["https://porch.test/login/abc?next=%2Fadmin", "https://porch.test/admin/settings/email"];
const words = `Open this to sign in: ${links[0]}. Or change it here: ${links[1]}. Didn't ask? Ignore this.`;

async function posted() {
  const bodies: Record<string, unknown>[] = [];
  const fetch = (async (_: unknown, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body ?? "{}")));
    return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
  }) as typeof globalThis.fetch;
  await mail.sendEmail({ to: "maya@example.test", kind: "signin", subject: `Sign in to ${brand.name}`, text: words }, fetch);
  assert.equal(bodies.length, 1);
  return bodies[0];
}

test("no remote image: nothing in the email loads from a server when it is opened", async () => {
  const body = await posted();
  const html = String(body.html ?? "");
  assert.doesNotMatch(html, /<img\b[^>]*\bsrc\s*=\s*["']?(https?:)?\/\//i, "an <img> loads from a server");
  assert.doesNotMatch(html, /url\(\s*["']?(https?:)?\/\//i, "a CSS background loads from a server");
  assert.doesNotMatch(html, /<(link|script|iframe|object|embed)\b/i);
  assert.equal(body.attachments ?? undefined, undefined);
});

test("no rewritten link: every address in the email is one the words hold, unchanged", async () => {
  const body = await posted();
  const found = `${body.text ?? ""} ${body.html ?? ""}`.match(/https?:\/\/[^\s"'<>)]+/g) ?? [];
  for (const l of links) assert.ok(String(body.text).includes(l), `${l} was changed in the text`);
  if (body.html) for (const l of links) assert.ok(String(body.html).includes(l.replace(/&/g, "&amp;")) || String(body.html).includes(l), `${l} was changed in the html`);
  for (const f of found) assert.ok(links.some((l) => f.replace(/[.,]$/, "") === l), `${f} is not one of the email's own links`);
});

test("the request asks Resend for no open or click tracking", async () => {
  const flat = JSON.stringify(await posted());
  assert.doesNotMatch(flat, /"(open_?tracking|click_?tracking|track_?opens|track_?clicks)"\s*:\s*true/i);
});
