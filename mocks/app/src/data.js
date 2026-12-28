// The made-up world: one established creator (Noor), one newcomer (whoever signs up), the owner's real public page, and the rules for names and addresses.
const DOMAIN = "porch.link", HELP = "help@porch.link", POSTAL = "PO Box 100, Sampletown";
const svg = (d, o = "") => raw(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${o}>${d}</svg>`);
const fill = (d) => raw(`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`);
const I = {
  go: raw('<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>'),
  share: svg('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  grab: svg('<path d="M5 9h14M5 15h14"/>'), next: svg('<path d="m9 5 7 7-7 7"/>'), play: fill('<path d="M8 5v14l11.5-7z"/>'), mail: svg('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>'),
  arrow: raw('<svg class="arrow" viewBox="0 0 60 120" aria-hidden="true"><path pathLength="1" d="M14 4c26 22 38 56 30 82-4 12-12 22-24 30m-1-19c-1 7 0 13 1 19 7-2 13-4 18-6"/></svg>'),
};
// Twelve platforms by host: colour and a drawn mark (the first three are src/components/marks.tsx's).
const P = {
  youtube: ["YouTube", /(^|\.)(youtube\.com|youtu\.be)$/, "#ff0033", fill('<path d="M8.5 6.5v11l9-5.5z"/>')],
  tiktok: ["TikTok", /(^|\.)tiktok\.com$/, "", fill('<path d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.4-1.6z"/>')],
  instagram: ["Instagram", /(^|\.)instagram\.com$/, "#d62976", svg('<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.9" cy="7.1" r=".6" fill="currentColor"/>')],
  x: ["X", /(^|\.)(x|twitter)\.com$/, "", svg('<path d="m5 5 14 14M19 5 5 19"/>')],
  threads: ["Threads", /(^|\.)threads\.(net|com)$/, "", svg('<path d="M16 12a4 4 0 1 0-1.2 2.9c1 1.6 4.2.9 4.2-2.9a7.5 7.5 0 1 0-3 6"/>')],
  facebook: ["Facebook", /(^|\.)facebook\.com$/, "#1666d8", svg('<path d="M15.5 5H14a3 3 0 0 0-3 3v12M8 12h6.5"/>', 'style="stroke-width:3"')],
  linkedin: ["LinkedIn", /(^|\.)linkedin\.com$/, "#0a63b8", svg('<path d="M6.5 10v8M6.5 6v.2M11 18v-8m0 4a3.3 3.3 0 0 1 6.6 0v4"/>', 'style="stroke-width:2.6"')],
  pinterest: ["Pinterest", /(^|\.)pinterest\.com$/, "#c8102e", svg('<path d="m9.5 20 2.6-10.5M8.4 13A4.6 4.6 0 1 1 13 15.200c-1.300 0-2.100-.7-2.100-.7"/>')],
  spotify: ["Spotify", /(^|\.)spotify\.com$/, "#157f3c", svg('<path d="M5.500 9c4.500-1.400 9.500-1 13 1M6.500 12.800c3.800-1.100 7.800-.7 10.700 1M7.500 16.300c3-.8 5.900-.5 8.200.8"/>')],
  twitch: ["Twitch", /(^|\.)twitch\.tv$/, "#7d3fe0", svg('<path d="M5 5h14v9l-4 4h-3l-2.500 2.500V18H5zM11 9v4M15 9v4"/>')],
  github: ["GitHub", /(^|\.)github\.com$/, "", svg('<path d="m8.500 8-4 4 4 4M15.500 8l4 4-4 4"/>')],
  patreon: ["Patreon", /(^|\.)patreon\.com$/, "#d9402f", svg('<circle cx="14" cy="10" r="4.500"/><path d="M6.500 5v14"/>')],
};
const MAILTO = svg('<rect x="3.500" y="6" width="17" height="12" rx="2.500"/><path d="m5 8 7 5.500L19 8"/>'), TEL = svg('<path d="M7 4h3l1.500 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500v3a2 2 0 0 1-2 2A15 15 0 0 1 5 6a2 2 0 0 1 2-2z"/>'), LINK = svg('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16-5-5-5-11 0-16z"/>');
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ""; } };
const platformOf = (url) => Object.keys(P).find((k) => P[k][1].test(hostOf(url)));
const mark = (url) => {
  const p = platformOf(url);
  if (p) return h`<span class="mark ${p}" ${raw(P[p][2] ? `style="background:${P[p][2]}"` : "")} aria-hidden="true">${P[p][3]}</span>`;
  return h`<span class="mark plain" aria-hidden="true">${/^mailto:/.test(url) ? MAILTO : /^tel:/.test(url) ? TEL : LINK}</span>`;
};
const shown = (url) => url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, "").replace(/\/$/, "");

// URL-1, as far as a page without a server can. Dangerous on purpose for the demo: any address with "free-prizes" or "verify-login" in it.
function checkUrl(typed) {
  let s = typed.trim();
  if (!s) return { err: "Paste an address first." };
  if (/^[^\s@/:]+@[^\s@/:]+\.[a-z]{2,}$/i.test(s)) s = `mailto:${s}`;
  const kind = s.replace(/\s/g, "").match(/^([a-z][a-z\d+.-]*):(?!\d)/i)?.[1].toLowerCase();
  if (kind && !["http", "https", "mailto", "tel"].includes(kind)) return { err: "Porch links can open a website, an email address or a phone number. This one does something else." };
  if (kind === "mailto") return /^mailto:[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s) ? { url: s } : { err: "That isn’t a web address. It should look like example.com/page." };
  if (kind === "tel") return /^tel:[+\d ()-]{5,}$/.test(s) ? { url: s } : { err: "That isn’t a web address. It should look like example.com/page." };
  let u;
  try { u = new URL(kind ? s : `https://${s}`); } catch { return { err: "That isn’t a web address. It should look like example.com/page." }; }
  if (u.username || u.password) return { err: "Take the username and password out of that address first." };
  if (/^(localhost|0\.|10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(u.hostname) || /\.(local|internal|localhost)$/.test(u.hostname)) return { err: "Only you can open that address. Use a public one." };
  if (/\s/.test(s) || !/\.[a-z\d-]{2,}$/i.test(u.hostname)) return { err: "That isn’t a web address. It should look like example.com/page." };
  if (/free-prizes|verify-login/.test(u.href)) return { flagged: true, url: u.href };
  return { url: u.href };
}
const handleIn = (url) => shown(url).match(/@[\w.-]+/)?.[0] ?? (platformOf(url) === "instagram" ? "@" + shown(url).split("/")[1] : "");

// HAN-1 to HAN-4: what the name field answers.
const RESERVED = ["admin", "api", "login", "signup", "stats", "settings", "help", "terms", "privacy", "report", "ops", "welcome", "qr", "signups"];
const HELD = ["youtube", "instagram", "tiktok", "google", "apple", "nike", "spotify", "porch", "support", "official"];
const TAKEN = ["stanleyzheng", "noor", "juniper", "sam", "northpier"];
const plainName = (s) => s.toLowerCase().replace(/[._-]/g, "").replace(/0/g, "o").replace(/[1i]/g, "l").replace(/3/g, "e").replace(/5/g, "s");
function checkHandle(typed, mine = []) {
  const s = typed.trim().toLowerCase();
  if (!s) return { empty: true };
  if (s.length < 3 || s.length > 30) return { err: "Use 3 to 30 characters." };
  if (!/^[a-z\d]([a-z\d]|[._-](?=[a-z\d]))*$/.test(s)) return { err: "Use letters, numbers, dots, dashes and underscores, starting and ending with a letter or number." };
  if (mine.includes(s)) return { ok: `${s} is free`, handle: s };
  if (HELD.map(plainName).includes(plainName(s))) return { err: `${s} is held for its owner. If that’s you, write to ${HELP}.`, held: true };
  if (RESERVED.includes(s) || TAKEN.includes(s) || db.retired.includes(s)) return { err: `${s} is taken. Try ${s}-1 or add a word.` };
  return { ok: `${s} is free`, handle: s };
}
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s.trim());

const img = (src) => raw(`<img src="${src}" alt="">`);
const STANLEY = {
  handle: "stanleyzheng", name: "Stanley Zheng", bio: "Software Engineer addicted to coffee and filming my life", photo: "%ME%", alt: "Stanley drinking an espresso by a sunny window", about: true, theme: "paper", paid: true,
  links: [["YouTube", "@stanley_zheng", "https://www.youtube.com/@stanley_zheng"], ["TikTok", "@stanley_zheng", "https://www.tiktok.com/@stanley_zheng"], ["Instagram", "@stanleyzhengss", "https://www.instagram.com/stanleyzhengss/"]].map(([name, line, url], i) => ({ id: `s${i}`, name, line, url, on: true })),
};
const link = (id, name, line, url, clicks, more) => ({ id, name, line, url, on: true, from: null, to: null, held: null, broken: null, clicks, ...more });
// Numbers for 7 days, 30 days and 12 months; every list adds up to its total.
const HIST = {
  views: [412, 1684, 11930], src: { Instagram: [221, 702, 4380], TikTok: [96, 455, 3015], YouTube: [58, 318, 2690], "QR code": [9, 64, 410], Direct: [28, 145, 1435] },
  dev: { Phone: [354, 1448, 10140], Computer: [46, 187, 1432], Tablet: [12, 49, 358] },
};
const noor = () => ({
  handle: "noor", name: "Noor Vale", bio: "Small-batch pots. The kiln opens every other Friday.", photo: "%NOOR%", alt: "A drawing of Noor in her studio, holding a bowl", about: true, tz: "America/New_York", email: "noor@example.com", theme: "paper", old: [], changed: null, confirmed: true, hist: true,
  links: [
    link("shop", "Shop the December kiln", "41 pots, first come", "https://noorvalepots.example/shop", [86, 268, 1580]),
    link("yt", "YouTube", "@noorvale.pots", "https://www.youtube.com/@noorvale.pots", [31, 141, 1190]),
    link("ig", "Instagram", "@noorvale.pots", "https://www.instagram.com/noorvale.pots", [22, 96, 760]),
    link("tt", "TikTok", "@noorvale.pots", "https://www.tiktok.com/@noorvale.pots", [15, 74, 540]),
    link("class", "Saturday wheel class", "Six places a week", "https://noorvalepots.example/classes", [15, 52, 262]),
    link("mail", "Write to me", "", "mailto:noor@noorvalepots.example", [2, 9, 78]),
  ],
  posts: [
    { slug: "kiln-opening", name: "Kiln opening, December", views: [203, 486, 486], clicks: [102, 231, 231] },
    { slug: "glaze-test", name: "Glaze test that failed", views: [41, 212, 812], clicks: [11, 58, 240] },
    { slug: "studio-tour", name: "Studio tour", views: [22, 148, 1904], clicks: [7, 49, 610] },
    { slug: "market-day", name: "Market day", views: [4, 61, 402], clicks: [1, 19, 118] },
  ],
  plan: { state: "free" }, domain: { state: "none" }, video: null, signups: { on: false, text: "", people: [] },
});
const paid = (since = START) => ({ state: "paid", since, until: nextYear(since) });
const PEOPLE = "ada.k@example.com, r.osei@example.com, june@example.org, tomas.b@example.com, wren@example.net, hallie.p@example.com, idris@example.org, m.castellan@example.com".split(", ");
const newcomer = (email) => ({ ...noor(), handle: "", name: "", bio: "", photo: "", alt: "", about: true, email, links: [], posts: [], hist: false, confirmed: true });
const world = () => ({ me: null, other: noor(), signedIn: false, open: true, claim: "", retired: [], mail: [], live: { views: 0, clicks: {}, src: {}, posts: {}, dev: {} }, notice: null, appeal: null, fix: false, desk: [], history: [], offline: false, bounced: false });
const LONG = {
  handle: "the-small-pottery-by-the-river", name: "Wilhelmina Featherstonehaugh-Montgomery of the River Pottery", bio: "Small-batch stoneware thrown, glazed and fired by hand in a very small shed at the bottom of a long garden; the kiln opens on every other Friday, rain or shine.",
  link: "Shop the December kiln opening before the last pots are gone", line: "@wilhelmina.featherstonehaugh.montgomery.pottery", url: "https://www.the-small-pottery-by-the-river.example/shop/december-kiln-opening?from=porch", email: "wilhelmina.featherstonehaugh@the-small-pottery-by-the-river.example", domain: "links.the-small-pottery-by-the-river.example",
};

// STAT: one range's numbers, history and what happened in this mock session together.
function stats(range) {
  const me = db.me, i = { 7: 0, 30: 1, 365: 2 }[range], H = me.hist ? HIST : { views: [0, 0, 0], src: {}, dev: {} }, L = db.live;
  const views = H.views[i] + L.views, at = (o) => Object.entries(o).map(([k, v]) => [k, v[i]]);
  const more = (rows, live) => { const m = new Map(rows); for (const [k, n] of Object.entries(live)) m.set(k, (m.get(k) ?? 0) + n); return [...m].filter(([, n]) => n).sort((a, b) => b[1] - a[1]); };
  const links = me.links.map((l) => ({ l, n: (l.clicks?.[i] ?? 0) + (L.clicks[l.id] ?? 0) })).sort((a, b) => b.n - a.n);
  const gone = (me.goneClicks?.[i] ?? 0);
  const posts = me.posts.map((p) => ({ p, v: p.views[i] + (L.posts[p.slug]?.v ?? 0), c: p.clicks[i] + (L.posts[p.slug]?.c ?? 0) })).sort((a, b) => b.v - a.v);
  return { views, clicks: links.reduce((a, x) => a + x.n, gone), links, gone, posts, src: more(at(H.src), L.src), dev: more(at(H.dev), L.dev), days: series(range, H, L.views) };
}
function series(range, H, today) {
  const seed = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }, day = [];
  const part = (from, count, total) => { // `count` days ending `from` days ago, adding up to `total`; Fridays (kiln day) run higher
    const w = Array.from({ length: count }, (_, k) => { const d = plus(-(from + count - 1 - k)); return .45 + seed(+iso(d).replaceAll("-", "") % 9973) * .7 + (d.getDay() === 5 ? .9 : 0); });
    const sum = w.reduce((a, b) => a + b, 0); let left = total;
    w.forEach((x, k) => { const n = k === count - 1 ? left : Math.min(left, Math.round((x / sum) * total)); left -= n; day.push({ d: plus(-(from + count - 1 - k)), n }); });
  };
  const [a, b, c] = H.views;
  const year = Math.round((new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()) - new Date(NOW.getFullYear(), NOW.getMonth() - 11, 1)) / DAY) + 1; // twelve calendar months, this one included
  part(30, year - 30, c - b); part(7, 23, b - a); part(0, 7, a);
  day.at(-1).n += today;
  if (range !== 365) return day.slice(-range).map((x) => ({ ...x, name: dWeek(x.d) }));
  const by = new Map();
  for (const x of day) { const k = `${MON[x.d.getMonth()]} ${x.d.getFullYear()}`; by.set(k, (by.get(k) ?? 0) + x.n); }
  return [...by].map(([name, n]) => ({ name, n }));
}
