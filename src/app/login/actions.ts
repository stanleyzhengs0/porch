"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { underLimit } from "@/db";
import { emailAddress, landing, network, signUpOpen } from "@/lib/signin";

// What the form says back: `bad` about the address, `failed` about the send, `sent` when S5 sent it again (a new value each time).
export type Said = { email?: string; bad?: string; failed?: string; sent?: number };

// "Email me a link" (S3, S4, S6) and "Send it again" (S5). The same answer whether or not the address has an account (ACC-7).
export async function emailLink(_: Said, form: FormData): Promise<Said> {
  const typed = String(form.get("email") ?? "").slice(0, 300);
  const email = emailAddress(typed);
  if (!email) return { email: typed, bad: "That doesn’t look like an email address." }; // nothing to count or send
  const next = landing(String(form.get("next") ?? ""));
  const open = signUpOpen();
  try {
    if (!(await underLimit("signin-network", network(await headers()), 20, "hour")) || !(await underLimit("signin", email, 5, "hour")))
      return { email: typed, failed: "Too many tries. Wait an hour, then try again." };
    // Auth.js answers a failed send with its error page's address instead of throwing
    if (open && !new URL(await signIn("email", { email, redirectTo: next, redirect: false })).pathname.endsWith("/verify-request")) throw new Error("not sent");
  } catch {
    // The email service or the database is down: either way no link that works went out, and trying again soon is the thing to do.
    console.error("a sign-in email wasn't sent");
    return { email: typed, failed: "We couldn’t send the email. Try again in a minute." };
  }
  if (!open) redirect("/signup"); // S3's closed words
  if (form.has("again")) return { sent: Date.now() };
  redirect(`/login/sent?${new URLSearchParams({ email, next })}`);
}
