"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sessionUser, signIn } from "@/auth";
import { handleFree, underLimit } from "@/db";
import { emailAddress, landing, network, pageAsked, sendConfirm, signUpOpen } from "@/lib/signin";

// What the form says back: `bad` about the address, `failed` about the send, `sent` when S5 sent it again (a new value each time).
export type Said = { email?: string; bad?: string; failed?: string; sent?: number };

// "Email me a link" (S3, S4, S6), "Send it again" (S5) and S7's email step, whose link confirms the address instead of signing in (E2).
// The same answer whether or not the address has an account (ACC-7).
export async function emailLink(_: Said, form: FormData): Promise<Said> {
  const typed = String(form.get("email") ?? "").slice(0, 300);
  const email = emailAddress(typed);
  if (!email) return { email: typed, bad: "That doesn’t look like an email address." }; // nothing to count or send
  const next = landing(String(form.get("next") ?? ""));
  const open = signUpOpen();
  const page = open ? pageAsked(next) : undefined, user = page && (await sessionUser());
  if (page && !user) redirect("/login?next=/welcome"); // signed out since: a sign-in link would start a second account
  if (page && user && !user.email && !(await handleFree(page.handle))) redirect(`/welcome?${new URLSearchParams(page)}`); // E2 never names someone else's page: S7 says it is taken
  try {
    if (!(await underLimit("signin-network", network(await headers()), 20, "hour")) || !(await underLimit("signin", email, 5, "hour")))
      return { email: typed, failed: "Too many tries. Wait an hour, then try again." };
    if (page && user && !user.email) await sendConfirm(user.id, email, page);
    // Auth.js answers a failed send with its error page's address instead of throwing
    else if (open && !new URL(await signIn("email", { email, redirectTo: next, redirect: false })).pathname.endsWith("/verify-request")) throw new Error("not sent");
  } catch {
    // The email service or the database is down: either way no link that works went out, and trying again soon is the thing to do.
    console.error("a sign-in email wasn't sent");
    return { email: typed, failed: "We couldn’t send the email. Try again in a minute." };
  }
  if (!open) redirect("/signup"); // S3's closed words
  if (form.has("again")) return { sent: Date.now() };
  redirect(`/login/sent?${new URLSearchParams({ email, next })}`);
}
