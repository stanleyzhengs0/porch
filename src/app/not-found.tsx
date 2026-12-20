import type { Metadata } from "next";
import { connection } from "next/server";
import { Notice } from "@/components/notice";
import { firstProfileId } from "@/db";

export const metadata: Metadata = { title: "Nothing here", robots: { index: false } };

// A mistyped path gets a way back to the page; when "/" itself is missing (nothing seeded, or the database down), there's none.
export default async function NotFound() {
  await connection(); // per request: built once, it would never know a profile exists
  // firstProfileId is kept once found, so a bot probing random paths costs no query after the first
  const seeded = await firstProfileId().catch(() => undefined);
  return (
    <Notice title="Nothing here" line="This page doesn’t exist.">
      {/* a plain link: the beacon runs only on a full load of "/" */}
      {seeded && <a className="back" href="/">Back to the page</a>}
    </Notice>
  );
}
