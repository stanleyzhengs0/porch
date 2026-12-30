import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SendAgain } from "@/components/email-link";
import { emailAddress, landing } from "@/lib/signin";

export const metadata: Metadata = { robots: { index: false } };

// S5. The address comes from the form's redirect; it says only that a link was asked for, never whether there's an account (ACC-7).
export default async function Sent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { email: asked, next } = await searchParams;
  const email = typeof asked === "string" ? emailAddress(asked) : undefined;
  if (!email) redirect("/login");
  const to = landing(typeof next === "string" ? next : undefined);
  return (
    <main className="door">
      <title>Check your email</title>{/* here, not in metadata: after the form's redirect Next adds that a moment late, and the tab has no name until then */}
      <h1>Check your email</h1>
      <p className="wrap">We sent a link to {email}. It works for one hour.</p>
      <SendAgain email={email} next={to} />
      <Link className="txt" href={`/login?${new URLSearchParams({ next: to })}`}>Use a different email</Link>
    </main>
  );
}
