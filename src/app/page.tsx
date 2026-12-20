import type { Metadata } from "next";
import Image from "next/image";
import { cache } from "react";
import { notFound } from "next/navigation";
import { marks } from "@/components/marks";
import { PorchLight } from "@/components/porch-light";
import { Share } from "@/components/share";
import { beaconScript } from "@/lib/beacon-script";
import { firstProfileId, readLinks, readProfile } from "@/db";

export const dynamic = "force-dynamic"; // read per request, so `next build` needs no database and an edit shows on the next load

// cache: the metadata and the page share one read per request.
const profile = cache(async () => {
  const id = await firstProfileId();
  if (!id) notFound();
  const [me, links] = await Promise.all([readProfile(id), readLinks(id)]); // one round trip, not two
  if (!me) notFound();
  return { id, me, links };
});

export async function generateMetadata(): Promise<Metadata> {
  const { me } = await profile();
  const description = me.bio || `${me.name}’s links`; // an empty bio still gets a preview line
  return {
    title: me.name,
    description,
    openGraph: { title: me.name, description, url: "/", type: "profile" },
    twitter: { card: "summary_large_image", title: me.name, description },
  };
}

export default async function Page() {
  const { me, links } = await profile();
  return (
    <>
      <Share title={me.name} />
      {/* Runs only on a full page load: React never runs a script it renders on the client, so never link to "/" with <Link>. */}
      <script dangerouslySetInnerHTML={{ __html: beaconScript }} />
      <main>
        <div className="pin">
          <figure className="polaroid">
            <div className="slot"><Image src={me.portrait} alt={me.portraitAlt} width={640} height={640} priority sizes="280px" /></div>
            <div className="sig" aria-hidden="true">{me.signature}</div>
          </figure>
          <span className="dot tl" aria-hidden="true" />
          <span className="dot br" aria-hidden="true" />
        </div>

        <div className="who">
          <h1>{me.name}</h1>
          <p className="bio">{me.bio}</p>
          <PorchLight timeZone={me.timeZone} />
        </div>

        {links.length > 0 && (
          <ul className="links">
            {links.map((l) => {
              const mark = marks[l.platform];
              return (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noopener" data-link={l.id}>
                    <span className="vh">{`${l.label}, ${l.handle}, ${l.line}`}</span>
                    <span className={`mark ${mark?.cls ?? ""}`} aria-hidden="true">{mark?.svg}</span>
                    <span className="name" aria-hidden="true"><b>{l.label}</b><span>{l.line}</span></span>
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
