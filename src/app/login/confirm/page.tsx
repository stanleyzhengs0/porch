import type { Metadata } from "next";
import Link from "next/link";
import { EmailLink } from "@/components/email-link";
import { brand } from "@/lib/brand";
import { emailAddress, landing, linkLive } from "@/lib/signin";

export const metadata: Metadata = { title: `Sign in to ${brand.name}`, robots: { index: false } };

// S6, where the emailed link lands. Opening it only looks (ACC-2); the button is what uses the link, at Auth.js's own callback.
export default async function Confirm({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { email: named, token, next } = await searchParams;
  const email = typeof named === "string" ? emailAddress(named) : undefined;
  const to = landing(typeof next === "string" ? next : undefined);
  if (!email || typeof token !== "string" || !(await linkLive(email, token)))
    return (
      <main className="door">
        <h1>That link has expired</h1>
        <p>Ask for a new one.</p>
        {email ? <EmailLink email={email} next={to} /> : <Link className="btn" href="/login">Email me a new link</Link>}
      </main>
    );
  return (
    <main className="door">
      <h1>Sign in to {brand.name}</h1>
      <p className="wrap">as {email}</p>
      <form action="/api/auth/callback/email">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="callbackUrl" value={to} />
        <button className="btn" type="submit">Sign in</button>
      </form>
    </main>
  );
}
