import type { Metadata } from "next";
import Link from "next/link";
import { porch } from "@/config/porch";
import { marks } from "@/components/marks";
import { summarize } from "@/lib/stats";
import { readHits } from "@/lib/store";

export const metadata: Metadata = { title: "Stats", robots: { index: false } };
export const dynamic = "force-dynamic";

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;

export default async function Stats({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = (await searchParams).days === "30" ? 30 : 7;
  const now = Date.now();
  const s = summarize(readHits(now - (days + 1) * 86_400_000), porch.links.map((l) => l.platform), days, now, porch.timeZone);
  const peak = Math.max(1, ...s.daily.map((d) => d.views));
  const top = Math.max(1, ...s.links.map((l) => l.clicks));

  return (
    <main className="stats">
      <header>
        <h1>Stats</h1>
        <nav aria-label="Range">
          {[7, 30].map((d) => (
            <Link key={d} href={`/stats?days=${d}`} aria-current={d === days ? "page" : undefined}>{d} days</Link>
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
            <li key={d.day} title={`${d.day}: ${d.views}`}>
              <i style={{ height: `${(d.views / peak) * 100}%` }} />
              <span className="vh">{d.day}: {d.views} views</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="links">
        <h2 id="links">Links</h2>
        <ul className="rows">
          {s.links.map((l) => {
            const link = porch.links.find((x) => x.platform === l.id)!;
            return (
              <li key={l.id}>
                <span className={`mark ${marks[link.platform].cls}`} aria-hidden="true">{marks[link.platform].svg}</span>
                <span className="what"><b>{link.label}</b><span className="bar"><i style={{ width: `${(l.clicks / top) * 100}%` }} /></span></span>
                <span className="num"><b>{l.clicks}</b><span>{pct(l.ctr)}</span></span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="pair">
        {([["referrers", "Where they came from", s.referrers], ["devices", "Devices", s.devices]] as const).map(([id, title, list]) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id}>{title}</h2>
            {list.length ? (
              <ul className="tally">{list.map((r) => <li key={r.name}><span>{r.name}</span><b>{r.views}</b></li>)}</ul>
            ) : <p className="none">No views yet</p>}
          </section>
        ))}
      </div>
    </main>
  );
}
