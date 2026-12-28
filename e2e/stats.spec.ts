import { test, expect } from "@playwright/test";
import { shared, signedIn } from "./owner.ts";
import { close, firstProfileId, readHits } from "../src/db/index.ts";

test.afterAll(close);

// Headless Chrome says "HeadlessChrome" and is rightly dropped as a bot; these tests visit as a real Mac would.
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const owner = { ...signedIn, userAgent: mac };

test("signed out, stats and every path under /admin go to /login, with nothing of the page", async ({ request }) => {
  // the trailing slash redirects to /admin/stats and is followed; %61 is "a"; .rsc, .json and the rsc header are Next's other doors
  const asks: { path: string; headers: Record<string, string> }[] = [
    ...["/admin/stats", "/admin/stats?days=30", "/admin", "/admin/anything", "/admin/a/b", "/admin/stats/", "/admin/stats.rsc", "/admin.json", "/%61dmin/stats"]
      .map((path) => ({ path, headers: {} })),
    { path: "/admin/stats", headers: { rsc: "1" } },
    { path: "/admin/stats", headers: { cookie: "authjs.session-token=" } }, // an empty cookie is no cookie
  ];
  for (const { path, headers } of asks) {
    const what = `${path} ${JSON.stringify(headers)}`;
    const res = await request.get(path, { headers, maxRedirects: 0 });
    expect([307, 308], what).toContain(res.status());
    expect(await res.text(), what).not.toMatch(/<|Views|Clicks|YouTube|Where they came from/); // nothing of the page (the body is the redirect's URL)
    const to = new URL(res.headers().location, "http://localhost:3100");
    if (res.status() === 307) expect(to.pathname, what).toBe("/login");
    else expect(to.pathname, what).toBe("/admin/stats"); // the trailing slash; that redirect is asked above too
  }
  for (const path of ["/admin/stats", "/admin/stats?days=30"])
    expect(new URL((await request.get(path, { maxRedirects: 0 })).headers().location, "http://localhost:3100").searchParams.get("next")).toBe(path);
});

// #20: stats moved under /admin; the old path is gone for everyone, owner included, and its 404 leads back to the page.
test("/stats is a 404, signed in or not", async ({ request }) => {
  for (const path of ["/stats", "/stats?days=30"]) {
    expect((await request.get(path)).status(), path).toBe(404);
    expect((await request.get(path, { headers: { cookie: `authjs.session-token=${shared}` } })).status(), path).toBe(404);
  }
});

// #35: as a bot (Headless Chrome's own agent) the beacon stops early, so the real visitors' path is checked too.
const safari = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";
// Both Mac runs are Chrome underneath, sending each agent's words; the hits they store prove the beacon took the visitors' path.
for (const [who, userAgent, stored] of [["a bot", undefined, 0], ["Chrome on a Mac", mac, 2], ["Safari's user agent", safari, 2]] as const)
  test(`no cookies and no third parties, from the page or the beacon, as ${who}`, async ({ browser }, info) => {
    const from = `https://cookie-${info.project.name}-${who.replace(/\W+/g, "-")}-${Date.now()}.test/`;
    const since = Date.now() - 1000;
    const context = await browser.newContext({ ...info.project.use, userAgent });
    const page = await context.newPage();
    await context.route((url) => url.host !== "localhost:3100", (r) => r.abort()); // never reach the real platforms
    const hosts = new Set<string>();
    const headers: Promise<string>[] = [];
    page.on("request", (r) => hosts.add(new URL(r.url()).host));
    page.on("response", (r) => headers.push(r.headerValue("set-cookie").then((c) => (c ? `${r.url()}: ${c}` : ""))));
    const sent = (n: number) => page.waitForResponse((r) => r.url().endsWith("/api/hit") && r.status() === 204 && n-- <= 1);
    const both = sent(2);
    await page.goto("/", { referer: from });
    // the click's beacon, without leaving; Instagram, since the count tests below read YouTube's and TikTok's clicks
    await page.getByRole("link", { name: /Instagram/ }).dispatchEvent("click");
    await both; // the view and the click were both sent, so the checks below see the beacon's traffic
    await page.waitForLoadState("networkidle");
    expect([...hosts]).toEqual(["localhost:3100"]);
    expect((await Promise.all(headers)).filter(Boolean)).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect((await readHits((await firstProfileId())!, since)).filter((h) => h.ref === new URL(from).hostname)).toHaveLength(stored);
    await context.close();
  });

test("the hit endpoint refuses anything but a view or a click on our links", async ({ request }) => {
  expect((await request.post("/api/hit", { data: { kind: "click", link: "evil" } })).status()).toBe(400);
  expect((await request.post("/api/hit", { data: "nonsense" })).status()).toBe(400);
});

test.describe(() => {
  test.use(owner);

  test("a view and a click land in stats, with where the visitor came from", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    const from = `https://e2e-${Date.now()}.test/`;
    await page.context().route(/youtube\.com/, (r) => r.fulfill({ body: "youtube" })); // never leave for the real site
    await page.goto("/", { referer: from });
    const before = await clicksOf(page, "YouTube");
    await page.goto("/", { referer: from });
    const tab = page.waitForEvent("popup");
    await page.getByRole("link", { name: /YouTube/ }).click();
    await (await tab).close();
    await expect.poll(() => clicksOf(page, "YouTube")).toBe(before + 1);
    // Each beacon lands on its own; reload until both views are in, rather than reading the page drawn while the click was awaited.
    const views = async () => {
      await page.goto("/admin/stats");
      const row = page.getByRole("region", { name: "Where they came from" }).getByRole("listitem").filter({ hasText: new URL(from).hostname });
      return (await row.count()) ? row.locator(".num b").textContent() : null;
    };
    await expect.poll(views).toBe("2 views");
  });

  test("bots aren't counted, people are", async ({ request }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    const [bot, person] = [`https://bot-${Date.now()}.test/`, `https://person-${Date.now()}.test/`];
    await request.post("/api/hit", { data: { kind: "view", ref: bot }, headers: { "user-agent": "Googlebot/2.1" } });
    await request.post("/api/hit", { data: { kind: "view", ref: person } }); // the owner block's Mac user agent
    const page = await (await request.get("/admin/stats?days=30")).text();
    expect(page).not.toContain(new URL(bot).hostname);
    expect(page).toContain(new URL(person).hostname);
  });

  test("a right-click (copy link) isn't a click; a middle-click is", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    await page.context().route((url) => url.host !== "localhost:3100", (r) => r.abort());
    const before = await clicksOf(page, "TikTok");
    await page.goto("/");
    const tiktok = page.getByRole("link", { name: /TikTok/ });
    await tiktok.dispatchEvent("auxclick", { button: 2 });
    await tiktok.dispatchEvent("auxclick", { button: 1 });
    await expect.poll(() => clicksOf(page, "TikTok")).toBe(before + 1);
  });

  test("the owner at /stats gets the 404 and its way back to the page", async ({ page }) => {
    expect((await page.goto("/stats"))!.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Back to the page" })).toHaveAttribute("href", "/");
    await expect(page.getByRole("heading", { name: "Stats" })).toHaveCount(0);
  });

  test("stats is noindex, and its range links stay under /admin", async ({ page }) => {
    await page.goto("/admin/stats");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    for (const d of [7, 30]) await expect(page.getByRole("link", { name: `${d} days` })).toHaveAttribute("href", `/admin/stats?days=${d}`);
  });

  test("a hit's body over 2 KB is refused", async ({ request }) => {
    expect((await request.post("/api/hit", { data: { kind: "view", ref: "x".repeat(3000) } })).status()).toBe(413);
  });

  test("screenshots of stats for QA, 7 and 30 days, a long referrer kept inside its row", async ({ page }, info) => {
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
    await page.request.post("/api/hit", { data: { kind: "view", ref: "https://t.co/x" }, headers: { "user-agent": iphone } });
    // #44: this project's own long host, and each view's beacon stored (its 204) before stats is read; a project that read
    // stats before its beacon landed passed only when another project's view of a shared host was already in the database.
    const long = `a-very-long-referring-site-name-for-the-overflow-check.${info.project.name}.example.org`;
    for (const referer of ["https://l.instagram.com/", `https://${long}/post`]) {
      const stored = page.waitForResponse((r) => r.url().endsWith("/api/hit") && r.status() === 204);
      await page.goto("/", { referer });
      await stored;
    }
    for (const days of [7, 30]) {
      await page.goto(`/admin/stats?days=${days}`);
      await expect(page.getByRole("link", { name: `${days} days` })).toHaveAttribute("aria-current", "page");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const row = page.getByRole("region", { name: "Where they came from" }).getByRole("listitem").filter({ hasText: long });
      const [name, count] = [await row.locator(".src").boundingBox(), await row.locator(".num").boundingBox()];
      expect(name!.x + name!.width).toBeLessThanOrEqual(count!.x);
      await page.screenshot({ path: `e2e/shots/admin-stats-${info.project.name}${days === 30 ? "-30" : ""}.png`, fullPage: true });
    }
  });
});

async function clicksOf(page: import("@playwright/test").Page, label: string) {
  await page.goto("/admin/stats");
  const row = page.getByRole("region", { name: "Links" }).getByRole("listitem").filter({ hasText: label });
  return parseInt((await row.locator(".num b").textContent())!);
}

test.describe("before the page's JavaScript loads", () => {
  test.use({ ...signedIn, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" });

  test("a visitor who leaves at once is still counted", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    const from = `https://quick-${Date.now()}.test/`;
    await page.route(/\/_next\/static\/.*\.js$/, () => {}); // React never arrives: the page is only its HTML
    await page.goto("/", { referer: from, waitUntil: "commit" });
    await page.waitForResponse((r) => r.url().endsWith("/api/hit"));
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await expect.poll(async () => (await (await page.request.get("/admin/stats")).text()).includes(new URL(from).hostname)).toBe(true);
  });
});
