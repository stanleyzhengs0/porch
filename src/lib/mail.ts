// The one file that speaks to Resend (docs/app/local-proof.md): every email goes out through sendEmail, every bounce comes in through bounceEvent.
// `fetch` is an argument, so unit tests need no server; PORCH_FAKES points it at the stand-in (e2e/fakes.ts).
import { createHmac, timingSafeEqual } from "node:crypto";
import { claimEmail, emailFailed, emailSent, markBounced } from "../db/index.ts";
import { brand } from "./brand.ts";

export type Email = { to: string; kind: string; subject: string; text: string; profileId?: number; key?: string };

const api = () => process.env.PORCH_FAKES?.trim() || "https://api.resend.com";

// MAIL-1: an email about a page goes once per key (sent_emails); a sign-in email has no page and leaves no row, as its link must not sit in a table.
// MAIL-2: plain text only, posted as written: no html, so no image to load and no link to rewrite; Resend's open and click tracking stay off.
export async function sendEmail(email: Email, fetch: typeof globalThis.fetch = globalThis.fetch) {
  const { to, kind, subject, text, profileId, key } = email;
  const once = profileId !== undefined && key !== undefined;
  if (once && !(await claimEmail(profileId, key, kind))) return; // already sent, or another try is sending it now
  const res = await fetch(`${api()}/emails`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY ?? ""}`, "content-type": "application/json",
      ...(once && { "idempotency-key": `${profileId}/${key}` }) }, // a reply lost on the way: Resend sends the retry no second time (kept 24 h)
    body: JSON.stringify({ from: `${brand.name} <hello@${brand.address}>`, to: [to], subject, text }),
    signal: AbortSignal.timeout(10_000), // well inside the 5 minutes claimEmail holds the key
  }).catch(() => undefined);
  if (res?.ok) return once ? emailSent(profileId, key) : undefined;
  if (once) await emailFailed(profileId, key); // the next try sends it again
  throw new Error(`email ${kind} not sent: ${res ? res.status : "unreachable"}`);
}

// The last line of every email.
export const footer = () => [brand.name, process.env.POSTAL_ADDRESS?.trim(), process.env.SUPPORT_EMAIL?.trim()].filter(Boolean).join(" · ");

const tolerance = 5 * 60; // seconds: an older signed message is a replay
// The stand-in's signing key (e2e/fakes.ts signs its bounces with it), used only while PORCH_FAKES is on, which production refuses (SYS-9).
export const standInSecret = `whsec_${Buffer.from("stand-in-only-not-a-real-key").toString("base64")}`;

// MAIL-3: Resend's webhook, signed the Svix way. True when the signature holds (a bounce then marks its addresses); false for anything forged,
// changed, unsigned or stale, which changes nothing.
export async function bounceEvent(body: string, headers: Headers) {
  const id = headers.get("svix-id"), ts = headers.get("svix-timestamp"), sigs = headers.get("svix-signature");
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim() || (process.env.PORCH_FAKES?.trim() ? standInSecret : undefined);
  if (!id || !ts || !sigs || !secret?.startsWith("whsec_") || !/^\d+$/.test(ts)) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > tolerance) return false;
  const want = createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`${id}.${ts}.${body}`).digest();
  const signed = sigs.split(" ").some((s) => {
    const [v, sig] = s.split(",");
    const got = Buffer.from(sig ?? "", "base64");
    return v === "v1" && got.length === want.length && timingSafeEqual(got, want);
  });
  if (!signed) return false;
  let event: { type?: unknown; data?: { to?: unknown; bounce?: { type?: unknown } } };
  try { event = JSON.parse(body); } catch { return false; }
  // Transient: refused for now, may arrive later (https://resend.com/docs/dashboard/emails/email-bounces)
  if (event?.type === "email.bounced" && event.data?.bounce?.type !== "Transient" && Array.isArray(event.data?.to))
    for (const to of event.data.to) if (typeof to === "string") await markBounced(to);
  return true;
}
