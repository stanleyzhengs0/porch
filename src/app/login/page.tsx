import type { Metadata } from "next";
import { Notice } from "@/components/notice";
import { signIn } from "@/auth";
import { landing } from "@/lib/signin";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// Auth.js sends every failure here as ?error=<code>: AccessDenied is our signIn callback refusing the account; the rest are a decline on
// GitHub or a broken round trip.
const said = (error: string | undefined) =>
  !error ? `${brand.name}’s admin is for its owner.` : error === "AccessDenied" ? "That GitHub account can’t sign in here." : "Sign-in didn’t finish. Try again.";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const { next, error } = await searchParams;
  const to = landing(typeof next === "string" ? next : undefined);
  return (
    <Notice title="Sign in" line={said(typeof error === "string" ? error : error?.[0])}>
      <form action={async () => { "use server"; await signIn("github", { redirectTo: to }); }}>
        <button className="continue" type="submit">Continue with GitHub</button>
      </form>
    </Notice>
  );
}
