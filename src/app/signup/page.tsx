import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailLink } from "@/components/email-link";
import { GitHubButton } from "@/components/github-button";
import { owner } from "@/auth";
import { brand } from "@/lib/brand";
import { landing, signUpOpen } from "@/lib/signin";

export const dynamic = "force-dynamic"; // PORCH_OPEN is read at request time, not baked in at build
export const generateMetadata = (): Metadata => ({ title: signUpOpen() ? "Make your page" : `${brand.name} isn’t open yet`, robots: { index: false } });

// S3
export default async function SignUp() {
  if (!signUpOpen())
    return (
      <main className="door">
        <h1>{brand.name} isn’t open yet</h1>
        <p>Only its owner can sign in for now.</p>
      </main>
    );
  const to = landing(undefined);
  if (await owner()) redirect(to);
  return (
    <main className="door">
      <h1>Make your page</h1>
      <EmailLink next={to} />
      <p className="or">or</p>
      <GitHubButton next={to} className="pill" />
      <p className="fine">By continuing you agree to the <a href="/terms">terms</a>. Here’s our <a href="/privacy">privacy page</a>.</p>
      <Link className="txt" href="/login">Have a page already? Sign in</Link>
    </main>
  );
}
