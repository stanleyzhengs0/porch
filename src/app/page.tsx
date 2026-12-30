import type { Metadata } from "next";
import Image from "next/image";
import { headers } from "next/headers";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { AboutMe } from "@/components/about-me";
import { marks } from "@/components/marks";
import { Share } from "@/components/share";
import { beaconScript } from "@/lib/beacon-script";
import { firstProfileId, profileByHandle, readLinks, readProfile } from "@/db";
import { firstLetter } from "@/lib/first-letter";
import { ownerHandle } from "@/lib/handle";
import { linkAddress } from "@/lib/link-address";
import { signUpOpen } from "@/lib/signin";

export const dynamic = "force-dynamic"; // read per request, so `next build` needs no database and an edit shows on the next load

// The hand lettering (Caveat Brush, OFL 1.1: public/hand.ofl.txt; its Latin and Greek capitals and digits, all a first letter needs) for a missing photo's letter, declared only on a page that needs it: "About me" is drawn, so no other page has a font to wait for.
const handFont = '@font-face { font-family: Hand; src: url(/hand.woff2); }';

// /<handle> is each account's page ([handle]/page.tsx re-exports this one); / is the operator's, until it becomes the product's home.
type Props = { params: Promise<{ handle?: string }> };

// cache: the metadata and the page share one read per request. `asked` is the path's handle; / has none.
const profile = cache(async (asked?: string) => {
  const id = asked === undefined ? await firstProfileId() : (await profileByHandle(asked).catch((e) => {
    // The database down is the error screen, as anyone's page may be there; until sign-up opens only the operator's is, so another path stays the 404.
    if (signUpOpen() || asked.toLowerCase() === ownerHandle) throw e;
  }))?.id;
  if (!id) notFound();
  const [me, links] = await Promise.all([readProfile(id), readLinks(id)]); // one round trip, not two
  if (!me) notFound();
  // Another case, or a name the page had. shortcut: drops the query (/StanleyZheng?utm_…, an old name's ?qr); HAN-6's story, which lets a handle change, keeps it
  if (asked !== undefined && asked !== me.handle) permanentRedirect(`/${me.handle}`);
  // Whatever the database holds, only an address that passes the check is shown (PAGE-4).
  const shown = links.flatMap((l) => { const url = linkAddress(l.url); return url ? [{ ...l, url }] : []; });
  return { id, me, links: shown };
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
      <script nonce={(await headers()).get("x-nonce") ?? undefined} data-page={me.handle} dangerouslySetInnerHTML={{ __html: beaconScript }} />
      {!me.portrait && <style>{handFont}</style>}
      <main>
        <div className="pin">
          <figure className="polaroid">
            <div className="slot">
              {me.portrait
                ? <Image src={me.portrait} alt={me.portraitAlt} width={640} height={640} priority sizes="(max-width: 482px) 50vw, 240px" />
                : <span className="letter" aria-hidden="true">{firstLetter(me.name)}</span>}
            </div>
          </figure>
          <AboutMe />
        </div>

        <div className="who">
          <h1>{me.name}</h1>
          {me.bio && <p className="bio">{me.bio}</p>}
        </div>

        {links.length > 0 && (
          <ul className="links">
            {links.map((l) => {
              const mark = marks[l.platform];
              return (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noopener nofollow ugc" data-link={l.id}>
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
