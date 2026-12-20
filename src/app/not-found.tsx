import type { Metadata } from "next";
import { connection } from "next/server";
import { Notice } from "@/components/notice";
import { firstProfileId, readProfile } from "@/db";

export const metadata: Metadata = { title: "Nothing here", robots: { index: false } };

// A mistyped path gets a way back to the page; when "/" itself is missing (nothing seeded, or the database down), there's none.
export default async function NotFound() {
  await connection(); // per request: built once, it would never know a profile exists
  const me = await firstProfileId().then((id) => (id ? readProfile(id) : undefined)).catch(() => undefined);
  return (
    <Notice title="Nothing here" line="This page doesn’t exist.">
      {/* a plain link: the beacon runs only on a full load of "/" */}
      {me && <a className="back" href="/">Go to {me.name}’s page</a>}
    </Notice>
  );
}
