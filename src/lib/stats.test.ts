import { test } from "node:test";
import assert from "node:assert/strict";
import { deviceOf, isBot, refHost, parseHit, summarize, sourceName, rangeWords, qrSource, fromQr, type Hit } from "./stats.ts";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0";
const ipad = "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";

test("device from the user agent", () => {
  assert.equal(deviceOf(iphone), "phone");
  assert.equal(deviceOf(android), "phone");
  assert.equal(deviceOf(ipad), "tablet");
  assert.equal(deviceOf(mac), "desktop");
  assert.equal(deviceOf(""), "desktop");
});

test("bots and link previews are not visitors", () => {
  assert.equal(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)"), true);
  assert.equal(isBot("facebookexternalhit/1.1"), true);
  assert.equal(isBot("Slackbot-LinkExpanding 1.0"), true);
  assert.equal(isBot("TwitterBot/1.0"), true);
  assert.equal(isBot(""), true);
  assert.equal(isBot(iphone), false);
});

test("referrer keeps only the host, and none for direct or our own page", () => {
  assert.equal(refHost("https://l.instagram.com/?u=https%3A%2F%2Fporch", "porch.example"), "l.instagram.com");
  assert.equal(refHost("https://www.tiktok.com/@stanley_zheng", "porch.example"), "tiktok.com");
  assert.equal(refHost("", "porch.example"), null);
  assert.equal(refHost("not a url", "porch.example"), null);
  assert.equal(refHost("https://porch.example/stats", "porch.example"), null);
});

test("a hit is checked at the door", () => {
  const ids = ["youtube", "tiktok"];
  assert.deepEqual(parseHit({ kind: "view", ref: "https://x.com/a" }, ids), { kind: "view", link: null, ref: "https://x.com/a", touch: false });
  assert.deepEqual(parseHit({ kind: "click", link: "youtube" }, ids), { kind: "click", link: "youtube", ref: "", touch: false });
  assert.equal(parseHit({ kind: "click", link: "evil" }, ids), null);
  assert.equal(parseHit({ kind: "click" }, ids), null);
  assert.equal(parseHit({ kind: "delete" }, ids), null);
  assert.equal(parseHit(null, ids), null);
  assert.equal(parseHit({ kind: "view", ref: "x".repeat(3000) }, ids)?.ref.length, 500);
});

test("a click names its link by id, and only this profile's visible links count (#18)", () => {
  const visible = ["4", "7"]; // the page's visible link ids, as the beacon sends them from data-link
  assert.deepEqual(parseHit({ kind: "click", link: "7" }, visible), { kind: "click", link: "7", ref: "", touch: false });
  assert.equal(parseHit({ kind: "click", link: "5" }, visible), null); // hidden, or another profile's
  assert.equal(parseHit({ kind: "click", link: 7 }, visible), null);
  assert.equal(parseHit({ kind: "click", link: "youtube" }, visible), null);
});

test("the summary over the last N days, per link", () => {
  const now = new Date("2026-12-18T12:00:00Z").getTime();
  const day = 86_400_000;
  const hits: Hit[] = [
    { ts: now - 1 * day, kind: "view", link: null, ref: "instagram.com", device: "phone" },
    { ts: now - 1 * day, kind: "view", link: null, ref: "instagram.com", device: "phone" },
    { ts: now - 2 * day, kind: "view", link: null, ref: null, device: "desktop" },
    { ts: now - 3 * day, kind: "view", link: null, ref: "tiktok.com", device: "phone" },
    { ts: now - 1 * day, kind: "click", link: "youtube", ref: null, device: "phone" },
    { ts: now - 2 * day, kind: "click", link: "youtube", ref: null, device: "phone" },
    { ts: now - 9 * day, kind: "view", link: null, ref: "old.com", device: "tablet" }, // outside 7 days
  ];
  const s = summarize(hits, ["youtube", "tiktok"], 7, now, "America/New_York");
  assert.equal(s.views, 4);
  assert.equal(s.clicks, 2);
  assert.deepEqual(s.links, [
    { id: "youtube", clicks: 2, ctr: 0.5 },
    { id: "tiktok", clicks: 0, ctr: 0 },
  ]);
  assert.deepEqual(s.referrers, [{ name: "Instagram", views: 2, share: 0.5 }, { name: "Direct", views: 1, share: 0.25 }, { name: "TikTok", views: 1, share: 0.25 }]);
  assert.deepEqual(s.devices, [{ name: "Phone", views: 3, share: 0.75 }, { name: "Desktop", views: 1, share: 0.25 }]);
  assert.equal(s.daily.length, 7);
  assert.deepEqual(s.daily.at(-1), { day: "2026-12-18", views: 0 });
  assert.deepEqual(s.daily.at(-2), { day: "2026-12-17", views: 2 });
});

test("no views is a CTR of zero, not NaN", () => {
  assert.equal(summarize([], ["youtube"], 30, Date.now(), "America/New_York").links[0].ctr, 0);
});

test("where they came from, in the words a person uses", () => {
  assert.equal(sourceName("l.instagram.com"), "Instagram");
  assert.equal(sourceName("instagram.com"), "Instagram");
  assert.equal(sourceName("m.youtube.com"), "YouTube");
  assert.equal(sourceName("tiktok.com"), "TikTok");
  assert.equal(sourceName("t.co"), "X");
  assert.equal(sourceName("lm.facebook.com"), "Facebook");
  assert.equal(sourceName("google.co.uk"), "Google");
  assert.equal(sourceName("www.google.com.au"), "Google");
  assert.equal(sourceName("google.evil.com"), "google.evil.com");
  assert.equal(sourceName("Direct"), "Direct");
  assert.equal(sourceName("blog.example.com"), "blog.example.com");
});

test("the range in words", () => {
  assert.equal(rangeWords("2026-12-12", "2026-12-18"), "Dec 12 – 18");
  assert.equal(rangeWords("2026-11-19", "2026-12-18"), "Nov 19 – Dec 18");
  assert.equal(rangeWords("2026-12-20", "2027-01-18"), "Dec 20, 2026 – Jan 18, 2027");
});

test("referrers and devices are tallied by name, each with its share", () => {
  const now = new Date("2026-12-18T17:00:00Z").getTime();
  const v = (ref: string | null, device: Hit["device"]): Hit => ({ ts: now, kind: "view", link: null, ref, device });
  const s = summarize([v("l.instagram.com", "phone"), v("instagram.com", "phone"), v(null, "desktop"), v("t.co", "phone")], [], 7, now, "America/New_York");
  assert.deepEqual(s.referrers, [{ name: "Instagram", views: 2, share: 0.5 }, { name: "Direct", views: 1, share: 0.25 }, { name: "X", views: 1, share: 0.25 }]);
  assert.deepEqual(s.devices, [{ name: "Phone", views: 3, share: 0.75 }, { name: "Desktop", views: 1, share: 0.25 }]);
});

test("each day once, in order, across daylight saving", () => {
  for (const at of ["2026-03-09T04:30:00Z", "2026-11-06T04:30:00Z", "2026-11-02T04:30:00Z"]) {
    const days = summarize([], [], 7, new Date(at).getTime(), "America/New_York").daily.map((d) => d.day);
    assert.equal(new Set(days).size, 7, at);
    for (let i = 1; i < 7; i++) assert.equal(Date.parse(days[i]) - Date.parse(days[i - 1]), 86_400_000, `${at}: ${days}`);
  }
  // 00:30 EDT on Mar 9: the week is Mar 3–9, Mar 8 included
  assert.deepEqual(summarize([], [], 7, Date.parse("2026-03-09T04:30:00Z"), "America/New_York").daily.map((d) => d.day).slice(-2), ["2026-03-08", "2026-03-09"]);
});

test("an iPad on iPadOS Safari says Macintosh but has touch", () => {
  assert.equal(deviceOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15", true), "tablet");
  assert.equal(deviceOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15", false), "desktop");
});

test("our own www host isn't a referrer", () => {
  assert.equal(refHost("https://www.porch.example/", "www.porch.example"), null);
  assert.equal(refHost("https://porch.example/", "www.porch.example"), null);
});

test("a month of a busy page summarizes fast", () => {
  const now = Date.now();
  const hits: Hit[] = Array.from({ length: 10_000 }, (_, i) => ({ ts: now - (i % 30) * 86_400_000, kind: "view", link: null, ref: null, device: "phone" }));
  const t = performance.now();
  summarize(hits, ["youtube"], 30, now, "America/New_York");
  assert.ok(performance.now() - t < 300, `took ${Math.round(performance.now() - t)} ms`);
});

test("a view from the QR code (#13): the beacon's qr flag, and the source named \"QR code\"", () => {
  assert.equal(fromQr({ kind: "view", qr: true }), true);
  for (const body of [{ kind: "view", qr: "yes" }, { kind: "view" }, { kind: "click", link: "4", qr: true }, null, "qr"]) assert.equal(fromQr(body), false, JSON.stringify(body));
  assert.equal(sourceName(qrSource), "QR code");
  assert.equal(refHost(`https://${qrSource}/`, "porch.example"), null); // no referrer's host can pass for it
  const now = new Date("2026-12-18T12:00:00Z").getTime();
  const s = summarize([{ ts: now, kind: "view", link: null, ref: qrSource, device: "phone" }], [], 7, now, "UTC");
  assert.deepEqual(s.referrers.map((r) => r.name), ["QR code"]);
});
