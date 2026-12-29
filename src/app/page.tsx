import type { Metadata } from "next";
import Image from "next/image";
import { headers } from "next/headers";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { AboutMe } from "@/components/about-me";
import { marks } from "@/components/marks";
import { Share } from "@/components/share";
import { beaconScript } from "@/lib/beacon-script";
import { firstProfileId, readLinks, readProfile } from "@/db";
import { ownerHandle } from "@/lib/handle";

export const dynamic = "force-dynamic"; // read per request, so `next build` needs no database and an edit shows on the next load

// / (until R2 makes it the product's home) and /<handle> (#52, [handle]/page.tsx re-exports this page) are the owner's page.
type Props = { params: Promise<{ handle?: string }> };

// cache: the metadata and the page share one read per request. `asked` is the path's handle; / has none.
const profile = cache(async (asked?: string) => {
  // R1: one owner, so any other handle is the 404, before any read: a probe of random paths costs no query, and the database down doesn't make it a 500
  if (asked !== undefined && asked.toLowerCase() !== ownerHandle) notFound();
  const id = await firstProfileId();
  if (!id) notFound();
  const [me, links] = await Promise.all([readProfile(id), readLinks(id)]); // one round trip, not two
  if (!me) notFound();
  if (asked !== undefined && asked.toLowerCase() !== me.handle.toLowerCase()) notFound(); // a database still on an older handle (docs/deploy.md §6)
  // shortcut: drops the query (a hand-typed /StanleyZheng?utm_…); bios and the QR code use the lowercase address
  if (asked !== undefined && asked !== me.handle) permanentRedirect(`/${me.handle}`);
  return { id, me, links };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { me } = await profile((await params).handle);
  const description = me.bio || `${me.name}’s links`; // an empty bio still gets a preview line
  return {
    title: me.name,
    description,
    alternates: { canonical: `/${me.handle}` }, // / and /<handle>?qr (#13) are the same page; bios point to /<handle> (#52)
    openGraph: { title: me.name, description, url: `/${me.handle}`, type: "profile" }, // the card's tags: opengraph-image.tsx, here and in [handle]/
    twitter: { card: "summary_large_image", title: me.name, description },
  };
}

export default async function Page({ params }: Props) {
  const { me, links } = await profile((await params).handle);
  return (
    <>
      <Share title={me.name} path={`/${me.handle}`} />
      {/* Runs only on a full page load: React never runs a script it renders on the client, so never link to "/" with <Link>. */}
      <script nonce={(await headers()).get("x-nonce") ?? undefined} dangerouslySetInnerHTML={{ __html: beaconScript }} />
      <main>
        <div className="pin">
          <figure className="polaroid">
            <div className="slot"><Image src={me.portrait} alt={me.portraitAlt} width={640} height={640} priority sizes="(max-width: 482px) 50vw, 240px" /></div>
          </figure>
          <AboutMe />
        </div>

        <div className="who">
          <h1>{me.name}</h1>
          <p className="bio">{me.bio}</p>
        </div>

        {links.length > 0 && (
          <ul className="links">
            {links.map((l) => {
              const mark = marks[l.platform];
              return (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noopener" data-link={l.id}>
                    <span className="vh">{[l.label, l.handle].filter(Boolean).join(", ")}</span>
                    <span className={`mark ${mark?.cls ?? ""}`} aria-hidden="true">{mark?.svg}</span>
                    <span className="name" aria-hidden="true"><b>{l.label}</b><span>{l.handle}</span></span>
                    <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
