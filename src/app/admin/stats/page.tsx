import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { owner, signedIn, signOut } from "@/auth";
import { marks } from "@/components/marks";
import { signUpOpen } from "@/lib/signin";
import { rangeWords, summarize } from "@/lib/stats";
import { readHits, readLinks, readProfile } from "@/db";

export const metadata: Metadata = { title: "Stats" }; // noindex from admin/layout.tsx
export const dynamic = "force-dynamic";

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const short = (day: string) => new Date(`${day}T00:00Z`).toLocaleString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function Stats({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await owner())) redirect(signUpOpen() && (await signedIn()) ? "/welcome" : "/login?next=/admin/stats"); // no page yet: S7 makes it
  const params = await searchParams;
  const days = params.days === "30" ? 30 : 7;
  // only ?days is read: any other parameter (an id, a handle) leaves the address, so the page never echoes the request's (SYS-2)
  if (Object.keys(params).some((k) => k !== "days")) redirect(days === 30 ? "/admin/stats?days=30" : "/admin/stats");
  const now = Date.now();
  const id = (await owner())!; // the session's page, never the request's
  const me = await readProfile(id);
  if (!me) notFound();
  const links = await readLinks(id, true); // hidden ones too: their clicks stay counted
  const s = summarize(await readHits(id, now - (days + 1) * 86_400_000), links.map((l) => String(l.id)), days, now, me.timeZone);
  const peak = Math.max(1, ...s.daily.map((d) => d.views));
  const ticks = [s.daily[0], s.daily[Math.floor(days / 2)], s.daily.at(-1)!];

  return (
    <main className="stats">
      <header>
        <div>
          <h1>Stats</h1>
          <p className="range">{rangeWords(s.daily[0].day, s.daily.at(-1)!.day)}</p>
        </div>
        <nav aria-label="Range">
          {[7, 30].map((d) => (
            <Link key={d} href={`/admin/stats?days=${d}`} aria-current={d === days ? "page" : undefined}>{d} days</Link>
          ))}
        </nav>
      </header>

      <dl className="totals">
        <div><dt>Views</dt><dd>{s.views}</dd></div>
        <div><dt>Clicks</dt><dd>{s.clicks}</dd></div>
        <div><dt>Click rate</dt><dd>{pct(s.views ? s.clicks / s.views : 0)}</dd></div>
      </dl>

      <section aria-labelledby="daily">
        <h2 id="daily">Views by day</h2>
        <ol className="daily">
          {s.daily.map((d) => (
            <li key={d.day} title={`${short(d.day)}: ${plural(d.views, "view")}`}>
              <i className={d.views ? undefined : "zero"} style={{ height: `${(d.views / peak) * 100}%` }} />
              <span className="vh">{short(d.day)}: {plural(d.views, "view")}</span>
            </li>
          ))}
        </ol>
        <p className="ticks" aria-hidden="true">{ticks.map((t) => <span key={t.day}>{short(t.day)}</span>)}</p>
      </section>

      <section aria-labelledby="links">
        <h2 id="links">Links</h2>
        <ul className="rows">
          {s.links.map((l, i) => {
            const link = links[i], mark = marks[link.platform];
            return (
              <li key={l.id}>
                <span className={`mark ${mark?.cls ?? ""}`} aria-hidden="true">{mark?.svg}</span>
                <span className="what">
                  <b>{link.label}</b>
                  <span className="bar" aria-hidden="true"><i style={{ width: `${Math.min(1, l.ctr) * 100}%` }} /></span>
                </span>
                <span className="num"><b>{plural(l.clicks, "click")}</b><span>{pct(l.ctr)} of views</span></span>
              </li>
            );
          })}
        </ul>
      </section>

      {([["referrers", "Where they came from", s.referrers], ["devices", "Devices", s.devices]] as const).map(([id, title, list]) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{title}</h2>
          {list.length ? (
            <ul className="tally">
              {list.map((r) => (
                <li key={r.name}>
                  <span className="src" title={r.name}>{r.name}</span>
                  <span className="num"><b>{plural(r.views, "view")}</b><span>{pct(r.share)}</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="none">No views yet</p>}
        </section>
      ))}

      <form className="signout" action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
        <button type="submit">Sign out</button>
      </form>
    </main>
  );
}
