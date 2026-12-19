import { test } from "node:test";
import assert from "node:assert/strict";
import { deviceOf, isBot, refHost, parseHit, summarize, type Hit } from "./stats.ts";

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
  assert.deepEqual(parseHit({ kind: "view", ref: "https://x.com/a" }, ids), { kind: "view", link: null, ref: "https://x.com/a" });
  assert.deepEqual(parseHit({ kind: "click", link: "youtube" }, ids), { kind: "click", link: "youtube", ref: "" });
  assert.equal(parseHit({ kind: "click", link: "evil" }, ids), null);
  assert.equal(parseHit({ kind: "click" }, ids), null);
  assert.equal(parseHit({ kind: "delete" }, ids), null);
  assert.equal(parseHit(null, ids), null);
  assert.equal(parseHit({ kind: "view", ref: "x".repeat(3000) }, ids)?.ref.length, 500);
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
  assert.deepEqual(s.referrers, [{ name: "instagram.com", views: 2 }, { name: "Direct", views: 1 }, { name: "tiktok.com", views: 1 }]);
  assert.deepEqual(s.devices, [{ name: "phone", views: 3 }, { name: "desktop", views: 1 }]);
  assert.equal(s.daily.length, 7);
  assert.deepEqual(s.daily.at(-1), { day: "2026-12-18", views: 0 });
  assert.deepEqual(s.daily.at(-2), { day: "2026-12-17", views: 2 });
});

test("no views is a CTR of zero, not NaN", () => {
  assert.equal(summarize([], ["youtube"], 30, Date.now(), "America/New_York").links[0].ctr, 0);
});
