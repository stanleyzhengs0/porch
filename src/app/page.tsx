import Image from "next/image";
import { porch } from "@/config/porch";
import { marks } from "@/components/marks";
import { PorchLight } from "@/components/porch-light";
import { Share } from "@/components/share";
import { beaconScript } from "@/lib/beacon-script";

export default function Page() {
  return (
    <>
      <Share title={porch.name} />
      {/* Runs only on a full page load: React never runs a script it renders on the client, so never link to "/" with <Link>. */}
      <script dangerouslySetInnerHTML={{ __html: beaconScript }} />
      <main>
        <div className="pin">
          <figure className="polaroid">
            <div className="slot"><Image src={porch.portrait.src} alt={porch.portrait.alt} width={640} height={640} priority sizes="280px" /></div>
            <div className="sig" aria-hidden="true">{porch.signature}</div>
          </figure>
          <span className="dot tl" aria-hidden="true" />
          <span className="dot br" aria-hidden="true" />
        </div>

        <div className="who">
          <h1>{porch.name}</h1>
          <p className="bio">{porch.bio}</p>
          <PorchLight timeZone={porch.timeZone} />
        </div>

        <ul className="links">
          {porch.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noopener" data-link={l.platform}>
                <span className="vh">{`${l.label}, ${l.handle}, ${l.says}`}</span>
                <span className={`mark ${marks[l.platform].cls}`} aria-hidden="true">{marks[l.platform].svg}</span>
                <span className="name" aria-hidden="true"><b>{l.label}</b><span>{l.says}</span></span>
                <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
