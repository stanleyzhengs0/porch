import type { Metadata } from "next";
import { headers } from "next/headers";
import { Notice } from "@/components/notice";
import { firstProfileId, handleFree } from "@/db";
import { brand } from "@/lib/brand";
import { signUpOpen } from "@/lib/signin";

export const generateMetadata = (): Metadata => ({ title: signUpOpen() ? "No page here" : "Nothing here", robots: { index: false } });

const decoded = (path: string) => { try { return decodeURIComponent(path); } catch { return path; } };

export default async function NotFound() {
  const path = (await headers()).get("x-path") ?? ""; // from the proxy; reading it also keeps this per request
  // S25: the name in the address is offered only if it can be claimed; why it can't be is never said
  if (signUpOpen()) {
    const name = decoded(path).slice(1).toLowerCase();
    const free = await handleFree(name).catch(() => false);
    return (
      <Notice title="No page here" line={free ? "Check the spelling, or make this one yours." : "Check the spelling."}>
        {free ? <a className="btn" href={`/signup?handle=${name}`}>Claim {name}</a> : <a className="btn" href="/">Go to {brand.name}</a>}
      </Notice>
    );
  }
  // Until sign-up opens, a mistyped path gets a way back to the one page; when "/" itself is missing (nothing seeded, or the database down), there's none.
  const seeded = await firstProfileId().catch(() => undefined);
  return (
    <Notice title="Nothing here" line="This page doesn’t exist.">
      {/* a plain link: the beacon runs only on a full load of "/" */}
      {seeded && <a className="back" href="/">Back to the page</a>}
    </Notice>
  );
}
