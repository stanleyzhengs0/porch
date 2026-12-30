import type { Metadata } from "next";
import { owner } from "@/auth";
import { bouncedEmail } from "@/db";

// Every page under /admin is the owner's: never indexed.
export const metadata: Metadata = { robots: { index: false } };

// MAIL-3: while the signed-in creator's address bounces, every admin page says so first.
export default async function Admin({ children }: { children: React.ReactNode }) {
  const id = await owner();
  const bounced = id ? await bouncedEmail(id) : undefined;
  return (
    <>
      {bounced && <aside className="bounced" aria-label="Email">We can’t reach you at {bounced}. Update it so you don’t miss a warning.</aside>}
      {children}
    </>
  );
}
