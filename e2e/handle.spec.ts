// #52: the owner's page at /<handle> from R1, so his bios point there and keep working when R2 makes / the product's home.
import { test, expect, type Page } from "@playwright/test";
import { signedIn } from "./owner.ts";
import { porch } from "../src/config/porch";
import { close, firstProfileId, readLinks, readProfile } from "../src/db/index.ts";

test.afterAll(close);

// as stats.spec.ts: Headless Chrome is rightly dropped as a bot, so the counted visits come as a real Mac would
const owner = { ...signedIn, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" };

const path = `/${porch.handle}`;
const canonical = `http://localhost:3100${path}`; // PORCH_URL on the test server (playwright.config.ts)

// What a visitor and a link preview get from an address: the profile's words and links, and the tags.
async function seen(page: Page) {
  const meta = (key: string) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).first().getAttribute("content");
  return {
    title: await page.title(),
    name: await page.getByRole("heading", { level: 1 }).textContent(),
    bio: await page.locator(".bio").textContent(),
    portrait: await page.locator(".slot img").getAttribute("alt"),
    links: await page.getByRole("list").getByRole("link").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.textContent, a.dataset.link])),
    share: await page.getByRole("button", { name: "Share this page" }).count(),
    beacon: await page.locator("script:not([src])").evaluateAll((s) => s.some((e) => e.textContent!.includes('"/api/hit"'))),
    description: await meta("description"),
    ogTitle: await meta("og:title"),
  };
}

test("the handle's address serves the same page as /, and / is still served, not redirected", async ({ page }, info) => {
  const id = (await firstProfileId())!;
  const [me, rows] = [(await readProfile(id))!, await readLinks(id)];
  const root = await page.goto("/");
  expect(root!.status()).toBe(200);
  expect(page.url()).toBe("http://localhost:3100/");
  const atRoot = await seen(page);
  expect((await page.goto(path))!.status()).toBe(200);
  expect(page.url()).toBe(canonical);
  expect(await seen(page)).toEqual(atRoot);
  expect(atRoot.name).toBe(me.name);
  expect(atRoot.links.map(([href]) => href)).toEqual(rows.map((l) => l.url));
  expect(atRoot.beacon).toBe(true);
  await page.waitForTimeout(1900); // the entrance settles, the arrow last
  await page.screenshot({ path: `e2e/shots/handle-${info.project.name}.png`, fullPage: true });
});

// Next's own share-card tags on both addresses: one og:image and one twitter:image each, cache-busted (?<hash>), each a PNG.
test("both addresses carry the share card's tags once, hashed, and the images load", async ({ page }) => {
  for (const at of ["/", path]) {
    await page.goto(at);
    for (const key of ["og:image", "twitter:image"]) {
      const tags = page.locator(`meta[name="${key}"], meta[property="${key}"]`);
      await expect(tags, `${at} ${key}`).toHaveCount(1);
      const url = new URL((await tags.getAttribute("content"))!);
      expect(url.search, `${at} ${key}`).toMatch(/^\?[0-9a-f]+$/);
      const res = await page.request.get(url.pathname + url.search);
      expect(res.headers()["content-type"], `${at} ${key}`).toBe("image/png");
    }
  }
});

test("an unknown path is the 404 without reading the database, so it stays a 404 when the database is down", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop-light", "one closed-port server; check once");
  for (const at of ["/someone-else", "/stanley"]) {
    const res = await request.get(`http://localhost:3101${at}`);
    expect(res.status(), at).toBe(404);
    expect(await res.text(), at).toContain("This page doesn’t exist.");
  }
  expect((await request.get(`http://localhost:3101${path}`)).status()).toBe(500); // the owner's page does read it
});

test("the canonical URL and og:url of both addresses are PORCH_URL/<handle>", async ({ page }) => {
  for (const at of ["/", path, `${path}?qr`, "/?utm_source=x"]) {
    await page.goto(at);
    await expect(page.locator('link[rel="canonical"]'), at).toHaveAttribute("href", canonical);
    await expect(page.locator('meta[property="og:url"]'), at).toHaveAttribute("content", canonical);
  }
});

test("another case or a trailing slash redirects to the handle; any other path is the 404", async ({ request }) => {
  for (const at of [`/${porch.handle.toUpperCase()}`, "/StanleyZheng", `${path}/`]) {
    const res = await request.get(at, { maxRedirects: 0 });
    expect(res.status(), at).toBe(308);
    expect(new URL(res.headers().location, "http://localhost:3100").pathname, at).toBe(path);
  }
  for (const at of ["/someone-else", `${path}x`, `/x${porch.handle}`, "/other", "/stanley"]) {
    const res = await request.get(at);
    expect(res.status(), at).toBe(404);
    expect(await res.text(), at).toContain("This page doesn’t exist."); // the not-found screen, not the page
  }
});

test.describe(() => {
  test.use(owner);

  test("a visit on either address, or a redirected one, counts once in stats", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    const views = async (host: string) => {
      await page.goto("/admin/stats");
      const row = page.getByRole("region", { name: "Where they came from" }).getByRole("listitem").filter({ hasText: host });
      return (await row.count()) ? row.locator(".num b").textContent() : null;
    };
    const stamp = Date.now();
    const visits = { "/": `root-${stamp}.test`, [path]: `handle-${stamp}.test`, "/StanleyZheng": `cased-${stamp}.test` };
    for (const [at, host] of Object.entries(visits)) {
      const stored = page.waitForResponse((r) => r.url().endsWith("/api/hit") && r.status() === 204);
      await page.goto(at, { referer: `https://${host}/` });
      await stored;
      await page.waitForLoadState("networkidle"); // a second beacon would have gone by now
    }
    for (const host of Object.values(visits)) await expect.poll(() => views(host), { message: host }).toBe("1 view");
  });
});
