// Analytics rules (P-2): what a hit is, who sent it, and the summary /stats shows. Pure, tested in stats.test.ts.
export type Device = "phone" | "tablet" | "desktop";
export type Hit = { ts: number; kind: "view" | "click"; link: string | null; ref: string | null; device: Device };

// touch: iPadOS Safari sends a Mac's user agent; a "Mac" with a touch screen is an iPad.
export const deviceOf = (ua: string, touch = false): Device =>
  /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) || (touch && /Macintosh/.test(ua)) ? "tablet" : /Mobi|iPhone|Android/i.test(ua) ? "phone" : "desktop";

// Crawlers and link-preview fetchers (Slack, iMessage, Facebook) aren't visitors; no user agent at all isn't either.
export const isBot = (ua: string) => !ua || /bot|crawl|spider|preview|facebookexternalhit|embedly|whatsapp|headless/i.test(ua);

export function refHost(ref: string, ownHost: string): string | null {
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    return host && host !== ownHost.replace(/^www\./, "") ? host : null;
  } catch {
    return null;
  }
}

// The beacon's body, from anyone on the internet: only a view, or a click on a link we have.
export function parseHit(body: unknown, linkIds: readonly string[]) {
  if (!body || typeof body !== "object") return null;
  const { kind, link, ref, touch } = body as Record<string, unknown>;
  const r = typeof ref === "string" ? ref.slice(0, 500) : "";
  const t = touch === true;
  if (kind === "view") return { kind, link: null, ref: r, touch: t } as const;
  if (kind === "click" && typeof link === "string" && linkIds.includes(link)) return { kind, link, ref: r, touch: t } as const;
  return null;
}

// A view from the QR code (#13): the beacon says so; stored in place of the referrer's host as a name no host can be (it has a space).
export const qrSource = "QR code";
export const fromQr = (body: unknown) => !!body && typeof body === "object" && (body as Record<string, unknown>).kind === "view" && (body as Record<string, unknown>).qr === true;

// A referrer's host as the platform people know it by; an unknown site keeps its host.
const sources: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, "Instagram"], [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"], [/(^|\.)tiktok\.com$/, "TikTok"],
  [/^t\.co$|(^|\.)(x|twitter)\.com$/, "X"], [/(^|\.)facebook\.com$/, "Facebook"], [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/, "Google"], [/(^|\.)reddit\.com$/, "Reddit"],
];
export const sourceName = (host: string) => sources.find(([re]) => re.test(host))?.[1] ?? host;

const month = (d: Date) => d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
export function rangeWords(from: string, to: string) {
  const [a, b] = [new Date(`${from}T00:00Z`), new Date(`${to}T00:00Z`)];
  const day = (d: Date) => d.getUTCDate();
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${month(a)} ${day(a)}, ${a.getUTCFullYear()} – ${month(b)} ${day(b)}, ${b.getUTCFullYear()}`;
  return month(a) === month(b) ? `${month(a)} ${day(a)} – ${day(b)}` : `${month(a)} ${day(a)} – ${month(b)} ${day(b)}`;
}

const tally = (names: string[]) =>
  [...names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map<string, number>())]
    .map(([name, views]) => ({ name, views, share: views / names.length }))
    .sort((a, b) => b.views - a.views);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function summarize(hits: Hit[], linkIds: readonly string[], days: number, now: number, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone }); // one formatter: building one per hit made 10k views take 10 s
  const [y, m, d] = fmt.format(now).split("-").map(Number);
  // Calendar days, not 24-hour steps: a 23- or 25-hour day around daylight saving would skip or repeat a date.
  const keys = Array.from({ length: days }, (_, i) => new Date(Date.UTC(y, m - 1, d - (days - 1 - i))).toISOString().slice(0, 10));
  const views: Hit[] = [], clicks: Hit[] = [], byDay = new Map<string, number>();
  for (const h of hits) {
    const day = fmt.format(h.ts);
    if (h.ts > now || day < keys[0]) continue;
    if (h.kind === "click") clicks.push(h);
    else { views.push(h); byDay.set(day, (byDay.get(day) ?? 0) + 1); }
  }
  return {
    views: views.length,
    clicks: clicks.length,
    links: linkIds.map((id) => {
      const n = clicks.filter((c) => c.link === id).length;
      return { id, clicks: n, ctr: views.length ? n / views.length : 0 };
    }),
    referrers: tally(views.map((v) => (v.ref ? sourceName(v.ref) : "Direct"))),
    devices: tally(views.map((v) => cap(v.device))),
    daily: keys.map((day) => ({ day, views: byDay.get(day) ?? 0 })),
  };
}
