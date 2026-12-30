import type { Metadata } from "next";
import Link from "next/link";
import { confirm } from "@/app/welcome/actions";
import { sessionUser } from "@/auth";
import { EmailLink, UseLink } from "@/components/email-link";
import { brand } from "@/lib/brand";
import { confirmLive, emailAddress, landing, linkLive, pageAsked } from "@/lib/signin";

type Asked = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const generateMetadata = async ({ searchParams }: Asked): Promise<Metadata> =>
  ({ title: (await searchParams).user ? "Confirm your email" : `Sign in to ${brand.name}`, robots: { index: false } });

// S6, where the emailed link lands. Opening it only looks (ACC-2); the button is what uses the link (api/auth/[...nextauth]/route.ts).
export default async function Confirm({ searchParams }: Asked) {
  const { email: named, token, next, user, handle, name } = await searchParams;
  const email = typeof named === "string" ? emailAddress(named) : undefined;
  // E2's link, from S7's email step: the same look before the button, which confirms the address instead of signing in.
  if (typeof user === "string") {
    const page = pageAsked(`/welcome?${new URLSearchParams({ handle: String(handle ?? ""), name: String(name ?? "") })}`);
    const asked = { user, email: email ?? "", token: String(token), handle: "", name: "", ...page };
    if (!email || !page || !(await confirmLive(user, email, asked.token)))
      return (
        <main className="door">
          <h1>That link has expired</h1>
          <p>Ask for a new one.</p>
          <Link className="btn" href={`/welcome?${new URLSearchParams({ handle: asked.handle, name: asked.name })}`}>Email me a new link</Link>
        </main>
      );
    return (
      <main className="door">
        <h1>Confirm your email</h1>
        <p className="wrap">{email}, for {brand.address}/{asked.handle}</p>
        {(await sessionUser())?.id === user ? (
          <form action={confirm}>
            {Object.entries(asked).map(([field, value]) => <input key={field} type="hidden" name={field} value={value} />)}
            <button className="btn" type="submit">Confirm</button>
          </form>
        ) : (
          <>
            <p>Open this link in the browser where you signed in with GitHub.</p>
            <p>Didn’t ask for this? Close this page.</p>
          </>
        )}
      </main>
    );
  }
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
      <UseLink email={email} token={token} next={to} />
    </main>
  );
}
