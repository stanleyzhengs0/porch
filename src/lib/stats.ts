// Analytics rules (P-2): what a hit is, who sent it, and the summary /stats shows. Pure, tested in stats.test.ts.
export type Device = "phone" | "tablet" | "desktop";
export type Hit = { ts: number; kind: "view" | "click"; link: string | null; ref: string | null; device: Device };

export const deviceOf = (ua: string): Device =>
  /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? "tablet" : /Mobi|iPhone|Android/i.test(ua) ? "phone" : "desktop";

// Crawlers and link-preview fetchers (Slack, iMessage, Facebook) aren't visitors; no user agent at all isn't either.
export const isBot = (ua: string) => !ua || /bot|crawl|spider|preview|facebookexternalhit|embedly|whatsapp|headless/i.test(ua);

export function refHost(ref: string, ownHost: string): string | null {
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    return host && host !== ownHost ? host : null;
  } catch {
    return null;
  }
}

// The beacon's body, from anyone on the internet: only a view, or a click on a link we have.
export function parseHit(body: unknown, linkIds: readonly string[]) {
  if (!body || typeof body !== "object") return null;
  const { kind, link, ref } = body as Record<string, unknown>;
  const r = typeof ref === "string" ? ref.slice(0, 500) : "";
  if (kind === "view") return { kind, link: null, ref: r } as const;
  if (kind === "click" && typeof link === "string" && linkIds.includes(link)) return { kind, link, ref: r } as const;
  return null;
}

const tally = (names: string[]) =>
  [...names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map<string, number>())]
    .map(([name, views]) => ({ name, views }))
    .sort((a, b) => b.views - a.views);

export function summarize(hits: Hit[], linkIds: readonly string[], days: number, now: number, timeZone: string) {
  const dayOf = (ts: number) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(ts);
  const keys = Array.from({ length: days }, (_, i) => dayOf(now - (days - 1 - i) * 86_400_000));
  const inRange = hits.filter((h) => h.ts <= now && dayOf(h.ts) >= keys[0]);
  const views = inRange.filter((h) => h.kind === "view");
  const clicks = inRange.filter((h) => h.kind === "click");
  return {
    views: views.length,
    clicks: clicks.length,
    links: linkIds.map((id) => {
      const n = clicks.filter((c) => c.link === id).length;
      return { id, clicks: n, ctr: views.length ? n / views.length : 0 };
    }),
    referrers: tally(views.map((v) => v.ref ?? "Direct")),
    devices: tally(views.map((v) => v.device)),
    daily: keys.map((day) => ({ day, views: views.filter((v) => dayOf(v.ts) === day).length })),
  };
}
