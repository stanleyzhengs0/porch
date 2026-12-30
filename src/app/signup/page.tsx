import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailLink } from "@/components/email-link";
import { GitHubButton } from "@/components/github-button";
import { signedIn } from "@/auth";
import { Closed } from "@/components/closed";
import { handleFree } from "@/db";
import { brand } from "@/lib/brand";
import { signUpOpen } from "@/lib/signin";

export const dynamic = "force-dynamic"; // PORCH_OPEN is read at request time, not baked in at build
export const generateMetadata = (): Metadata => ({ title: signUpOpen() ? "Make your page" : `${brand.name} isn’t open yet`, robots: { index: false } });

// S3. A name brought along (S25's button) goes in the emailed link's `next`, so it is on S7 in whichever browser opens it.
export default async function SignUp({ searchParams }: { searchParams: Promise<{ handle?: string | string[] }> }) {
  if (!signUpOpen()) return <Closed />;
  const { handle } = await searchParams;
  const name = typeof handle === "string" && /^[\w.-]{1,30}$/.test(handle) ? handle.toLowerCase() : undefined; // a taken one too: S7 says so
  const to = name ? `/welcome?handle=${name}` : "/welcome";
  if (await signedIn()) redirect(to);
  return (
    <main className="door">
      <h1>Make your page</h1>
      {name && (await handleFree(name)) && <p className="wrap">{brand.address}/{name} is next.</p>}
      <EmailLink next={to} />
      <p className="or">or</p>
      <GitHubButton next={to} className="pill" />
      <p className="fine">By continuing you agree to the <a href="/terms">terms</a>. Here’s our <a href="/privacy">privacy page</a>.</p>
      <Link className="txt" href="/login">Have a page already? Sign in</Link>
    </main>
  );
}
