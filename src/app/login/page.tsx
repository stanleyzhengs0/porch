import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailLink } from "@/components/email-link";
import { GitHubButton } from "@/components/github-button";
import { Notice } from "@/components/notice";
import { signedIn } from "@/auth";
import { landing, signUpOpen } from "@/lib/signin";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// Auth.js sends every failure here as ?error=<code>: AccessDenied is our signIn callback refusing the account; the rest are a decline on
// GitHub or a broken round trip. The two that point to the email form are said only where there is one.
const said = (error: string, open: boolean) =>
  error === "AccessDenied" ? "That GitHub account can’t sign in here."
  : open && error === "Verification" ? "That link has expired. Ask for a new one."
  : open && error === "OAuthAccountNotLinked" ? `That email already has a ${brand.name} account. Sign in with an email link instead.`
  : "Sign-in didn’t finish. Try again.";

// S4. While sign-up is closed only the owner signs in, so it stays R1's screen: GitHub's button alone.
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const { next, error } = await searchParams;
  const to = landing(typeof next === "string" ? next : undefined);
  const code = typeof error === "string" ? error : error?.[0];
  if (!signUpOpen())
    return (
      <Notice title="Sign in" line={code ? said(code, false) : `${brand.name}’s admin is for its owner.`}>
        <GitHubButton next={to} className="continue" />
      </Notice>
    );
  if (await signedIn()) redirect(to); // with no page yet, the stats page sends them on to S7
  return (
    <main className="door">
      <h1>Sign in</h1>
      {code && <p className="err" role="alert">{said(code, true)}</p>}
      <EmailLink next={to} />
      <p className="or">or</p>
      <GitHubButton next={to} className="pill" />
      <Link className="txt" href="/signup">New here? Make a page</Link>
    </main>
  );
}
