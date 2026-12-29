import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { bouncedPages } from "@/db";

export const metadata: Metadata = { title: "Desk", robots: { index: false } };
export const dynamic = "force-dynamic";

const when = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) + " UTC";

// S20, the desk: the operator only (the session's owner flag, src/lib/signin.ts); anyone else gets the plain 404 (OPS-1).
// Each list is added by the story that first fills it; R2.3's is "Couldn't email".
export default async function Desk() {
  const session = (await auth()) as { owner?: boolean } | null;
  if (!session?.owner) notFound();
  const bounced = await bouncedPages();
  return (
    <main className="stats desk">
      <h1>Desk</h1>
      {bounced.length ? (
        <section aria-labelledby="bounced">
          <h2 id="bounced">Couldn&apos;t email</h2>
          <ul className="tally">
            {bounced.map((p) => (
              <li key={p.handle}><span className="src"><b>{p.handle}</b> · address bounced</span><span className="none">{when(p.at!)}</span></li>
            ))}
          </ul>
        </section>
      ) : <p className="none">Nothing needs you.</p>}
    </main>
  );
}
