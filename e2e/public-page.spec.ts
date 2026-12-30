// R2.7 (#66): every account's page at /{handle} (S2), and S25 at a handle nobody has.
// Servers of its own with sign-up open, and a database of its own; run on one project, which sets the sizes itself.
// Open, because S25's "Claim {handle}" leads to sign-up. The shared servers (playwright.config.ts) have PORCH_OPEN unset, and the older
// specs hold them to today's not-found screen, also with the database down (handle.spec.ts, states.spec.ts); both hold side by side.
// Not here, as other stories own them: the footer (PAGE-7, R2.26), held parts (R2.23), the accounts row and circle (R2.16).
import { test, expect, type Browser, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { brand } from "../src/lib/brand.ts";
import { ownerHandle } from "../src/lib/handle.ts";
import { claimHandle, close, profileByHandle, readHits } from "../src/db/index.ts";
import { end, insertLinks, makePage, removePage } from "../src/db/testing.ts";
import { ownerGitHubId } from "./owner.ts";

const base = "http://localhost:3141", down = "http://localhost:3142"; // down: its database can't be reached
const servers: ChildProcess[] = [];
const shared = process.env.DATABASE_URL!;
const own = Object.assign(new URL(shared), { pathname: "/porch_e2e_public" }).href;
const env = (at: string, database: string) => ({ ...process.env, DATABASE_URL: database, PORCH_URL: at, PORCH_FAKES: "http://127.0.0.1:3190", PORCH_OPEN: "1", HANDLE_HASH_KEY: "k".repeat(32),
  AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId });

async function serve(at: string, database: string) {
  servers.push(spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", new URL(at).port], { env: env(at, database), detached: true, stdio: "ignore" }));
  await expect.poll(() => fetch(`${at}/me.jpg`, { headers: { connection: "close" } }).then((r) => r.ok, () => false), { timeout: 60_000 }).toBe(true);
}
// The rows testing.ts can't write (src/db/public-page.test.ts).
const write = (...words: string[]) => execFileSync(process.execPath, ["src/db/public-page.test.ts", ...words], { env: env(base, own), stdio: ["ignore", "ignore", "inherit"] });

// Two accounts that differ in every field a page shows.
type Link = { platform: string; label: string; handle: string; url: string };
const people = [
  { handle: "maya.clay", name: "Maya Clay", bio: "Pots, thrown slowly.", portrait: "/me.jpg", links: [
    { platform: "youtube", label: "Studio videos", handle: "@maya.clay", url: "https://elsewhere.test/maya/videos" },
    { platform: "instagram", label: "New pots", handle: "@maya.pots", url: "https://elsewhere.test/maya/pots" }] },
  { handle: "theo-park", name: "Theo Park", bio: "Field recordings from quiet places.", portrait: "/./me.jpg", links: [ // the same file under another path
    { platform: "tiktok", label: "Walks", handle: "@theo.walks", url: "https://elsewhere.test/theo/walks" },
    { platform: "youtube", label: "Long takes", handle: "@theo.takes", url: "https://elsewhere.test/theo/takes" },
    { platform: "instagram", label: "Stills", handle: "@theo.stills", url: "https://elsewhere.test/theo/stills" }] },
];
const [maya, theo] = people;
const ids: Record<string, number> = {}, linkIds: Record<string, number[]> = {};

async function account(p: { handle: string; name: string; bio: string; links?: Link[] }) {
  const id = ids[p.handle] = await makePage({ handle: p.handle, name: p.name, bio: p.bio, time_zone: "UTC" });
  // written last first, so only `position` gives the order
  const rows = (p.links ?? []).map((l, position) => ({ ...l, profile_id: id, position, visible: true })).reverse();
  if (rows.length) linkIds[p.handle] = (await insertLinks(rows)).reverse();
  return id;
}

test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own ports and database, and sets the sizes itself");
  test.setTimeout(150_000);
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env: env(base, own), stdio: ["ignore", "ignore", "inherit"] });
  process.env.DATABASE_URL = own; // this file's reads and writes too: both clients open again on it
  await end();
  await close();
  for (const p of people) await account(p);
  write("photo", theo.handle, theo.portrait);
  await insertLinks([{ profile_id: ids[maya.handle], platform: "youtube", label: "Hidden one", handle: "@hidden", url: "https://elsewhere.test/hidden", position: 9, visible: false }]);
  await serve(base, own);
  await serve(down, "postgres://localhost:1/porch");
});
test.afterAll(async () => {
  process.env.DATABASE_URL = shared; // the worker's next file reads the run's own database
  await end();
  await close();
  for (const s of servers) try { process.kill(-s.pid!); } catch {}
  // a failed test starts a new worker, which needs the ports back
  if (servers.length) for (const at of [base, down]) await expect.poll(() => fetch(`${at}/me.jpg`, { headers: { connection: "close" } }).then(() => true, () => false), { timeout: 15_000 }).toBe(false);
});

// The judge looks at these: three sizes, light and dark, each with axe and nothing pushed sideways.
async function shoot(page: Page, name: string) {
  for (const [size, width, height] of [["phone", 390, 844], ["tablet", 768, 1024], ["desktop", 1440, 900]] as const)
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" }); // at rest
      await page.waitForTimeout(300); // the colour transitions
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${size} scrolls sideways`).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), `${name} ${size} ${colorScheme}`).toEqual([]);
      await page.screenshot({ path: `e2e/shots/${name}-${size}-${colorScheme}.png`, fullPage: true });
    }
}
const open = async (page: Page, path: string, status = 200) => expect((await page.goto(base + path))?.status(), path).toBe(status);
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const list = (page: Page) => page.getByRole("list").getByRole("link");
const meta = (page: Page, key: string) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).first().getAttribute("content");

test("PAGE-1: two accounts' pages each show their own rows, and differ in every shown field, title, description and share card", async ({ page }) => {
  test.setTimeout(90_000);
  const seen: Record<string, unknown>[] = [];
  for (const p of people) {
    await open(page, `/${p.handle}`);
    await expect(heading(page)).toHaveText(p.name);
    await expect(page.locator(".bio")).toHaveText(p.bio);
    await expect(page.locator(".polaroid img")).toHaveAttribute("src", new RegExp(encodeURIComponent(p.portrait)));
    await expect(page.locator(".polaroid img")).toHaveAttribute("alt", `${p.name} portrait`);
    await expect(list(page)).toHaveCount(p.links.length); // the hidden one isn't there
    for (const [i, l] of p.links.entries()) {
      await expect(list(page).nth(i)).toHaveAttribute("href", l.url);
      await expect(list(page).nth(i)).toHaveAccessibleName(`${l.label}, ${l.handle}`);
    }
    await expect(page).toHaveTitle(p.name);
    for (const key of ["og:title", "twitter:title"]) expect(await meta(page, key), key).toBe(p.name);
    for (const key of ["description", "og:description", "twitter:description"]) expect(await meta(page, key), key).toBe(p.bio);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${base}/${p.handle}`);
    expect(await meta(page, "og:url")).toBe(`${base}/${p.handle}`);
    const cards: Record<string, string> = {};
    for (const key of ["og:image", "twitter:image"]) {
      const { pathname, search } = new URL((await meta(page, key))!);
      const res = await page.request.get(base + pathname + search);
      expect(res.status(), key).toBe(200);
      expect(res.headers()["content-type"], key).toBe("image/png");
      cards[key] = (await res.body()).toString("base64");
    }
    seen.push({ ...cards, title: await page.title(), description: await meta(page, "description"), name: await heading(page).textContent(), bio: await page.locator(".bio").textContent(),
      photo: await page.locator(".polaroid img").getAttribute("src"), alt: await page.locator(".polaroid img").getAttribute("alt"), links: await list(page).allTextContents() });
    await shoot(page, `public-${p.handle}`);
  }
  for (const field of Object.keys(seen[0])) expect(seen[0][field], `${field} is the same on both pages`).not.toEqual(seen[1][field]);
  // and the operator's page still answers at both of its addresses, with neither's rows
  for (const at of ["/", `/${ownerHandle}`]) {
    await open(page, at);
    for (const p of people) await expect(heading(page)).not.toHaveText(p.name);
  }
});

test("PAGE-1: S2's parts come in order: Share, the photo with About me, the name, the bio, the links", async ({ page }) => {
  await open(page, `/${maya.handle}`);
  await expect(page.getByRole("button", { name: "Share this page" })).toBeVisible();
  await expect(page.locator(".pin .scribble")).toBeVisible();
  const parts = ["button[aria-label], button", ".polaroid", "h1", ".bio", "ul"];
  expect(await page.evaluate((parts) => {
    const at = parts.map((p) => document.querySelector(p)!);
    return at.slice(1).map((e, i) => !!(at[i].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
  }, parts)).toEqual([true, true, true, true]);
  const tops = await page.evaluate((parts) => parts.map((p) => document.querySelector(p)!.getBoundingClientRect().top), parts.slice(1));
  expect(tops, "down the page").toEqual([...tops].sort((a, b) => a - b));
});

test("PAGE-1: new, no links: the photo, name and bio, no list, and no line about it", async ({ page }) => {
  test.setTimeout(60_000);
  await account({ handle: "new-here", name: "Nora New", bio: "Just started." });
  await open(page, "/new-here");
  await expect(heading(page)).toHaveText("Nora New");
  await expect(page.locator(".bio")).toHaveText("Just started.");
  await expect(page.getByRole("img", { name: "Nora New portrait" })).toBeVisible();
  await expect(page.locator("main ul")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(/nothing here|no links/i);
  await shoot(page, "public-no-links");
});

test("PAGE-1: no photo: the empty Polaroid with the name's first letter, and a share card all the same", async ({ page }) => {
  test.setTimeout(60_000);
  await account({ handle: "no-photo", name: "Petra Plain", bio: "Camera shy.", links: maya.links });
  write("photo", "no-photo", "");
  await open(page, "/no-photo");
  await expect(heading(page)).toHaveText("Petra Plain");
  await expect(page.locator(".polaroid")).toBeVisible();
  await expect(page.locator(".polaroid img")).toHaveCount(0);
  // typed or, as "About me" is, drawn: a drawn one is the judge's to read
  const letter = await page.locator(".polaroid").evaluate((e) => ({ text: e.textContent!.trim(), drawn: e.querySelectorAll("svg path").length }));
  expect(letter.text === "P" || (letter.text === "" && letter.drawn > 0), JSON.stringify(letter)).toBe(true);
  const { pathname, search } = new URL((await meta(page, "og:image"))!);
  const card = await page.request.get(base + pathname + search);
  expect([card.status(), card.headers()["content-type"]]).toEqual([200, "image/png"]);
  await shoot(page, "public-no-photo");
});

test("PAGE-1: no bio: the name alone, no gap, and a description that still names the page", async ({ page }) => {
  test.setTimeout(60_000);
  await account({ handle: "no-bio", name: "Quiet Quinn", bio: "", links: maya.links });
  await open(page, "/no-bio");
  await expect(heading(page)).toHaveText("Quiet Quinn");
  expect(await page.locator(".bio").evaluateAll((all) => all.filter((e) => e.getClientRects().length).length), "an empty bio still takes its space").toBe(0);
  expect(await meta(page, "description")).toContain("Quiet Quinn");
  await shoot(page, "public-no-bio");
});

test("PAGE-1: a 60-letter name, a 160-letter bio and a 60-letter link name wrap at 320px", async ({ page }) => {
  test.setTimeout(60_000);
  const name = "Wilhelmina Featherstonehaugh-".repeat(3).slice(0, 60), bio = "An unusually long sentence about clay. ".repeat(5).slice(0, 160), label = "Watch every studio video ".repeat(3).slice(0, 60);
  await account({ handle: "long-words", name, bio, links: [{ platform: "youtube", label, handle: "@" + "m".repeat(40), url: "https://elsewhere.test/long" }] });
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/long-words");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for (const [part, text] of [["h1", name], [".bio", bio], [".links .name b", label]]) {
    const el = page.locator(part);
    await expect(el).toHaveText(text);
    const at = await el.evaluate((e) => {
      const { left, right, height } = e.getBoundingClientRect();
      return { left, right, lines: height / parseFloat(getComputedStyle(e).fontSize), clipped: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" };
    });
    expect(at.left, part).toBeGreaterThanOrEqual(0);
    expect(at.right, part).toBeLessThanOrEqual(320);
    expect(at.lines, `${part} is on one line`).toBeGreaterThan(1.8);
    expect(at.clipped, `${part} is cut off`).toBe(false);
  }
  await page.screenshot({ path: "e2e/shots/public-long-320.png", fullPage: true });
  await shoot(page, "public-long");
});

test("PAGE-1: a page's older handle, and its handle in capitals, go to the handle it has now", async ({ page }) => {
  expect(await claimHandle(ids[maya.handle], "maya.before")).toBeUndefined(); // a name it has too, not its current one
  for (const at of ["/maya.before", "/Maya.Clay"]) {
    await open(page, at);
    expect(page.url(), at).toBe(`${base}/${maya.handle}`);
    await expect(heading(page)).toHaveText(maya.name);
  }
});

test("PAGE-1: the database down: an account's address is the error screen, not a 404", async ({ page }) => {
  test.setTimeout(60_000);
  expect((await page.goto(`${down}/${maya.handle}`))?.status()).toBe(500);
  await expect(heading(page)).toHaveText(/^Something went wrong/);
  await expect(page.getByText("Try again in a minute.")).toBeVisible();
  await shoot(page, "public-database-down");
});

const claim = (page: Page) => page.locator("a, button").filter({ hasText: /claim/i });
const home = (page: Page) => page.getByRole("link", { name: `Go to ${brand.name}` });
async function notFound(page: Page, handle: string) {
  await open(page, `/${handle}`, 404);
  await expect(heading(page), handle).toHaveText("No page here");
  await expect(page.locator("main"), handle).toContainText("Check the spelling");
  await expect(page.locator('meta[name="robots"]').first(), handle).toHaveAttribute("content", /noindex/);
}
async function notOffered(page: Page, handle: string) {
  await notFound(page, handle);
  await expect(claim(page), `${handle} is offered`).toHaveCount(0);
  await expect(home(page), handle).toHaveAttribute("href", "/");
}

test("PAGE-2: a free name gets S25 and is offered; the offer leads to sign-up with the name", async ({ page }) => {
  test.setTimeout(60_000);
  await notFound(page, "willow-and-fern");
  await expect(page.locator("main")).toContainText("Check the spelling, or make this one yours.");
  await expect(claim(page)).toHaveCount(1);
  await expect(claim(page)).toHaveText("Claim willow-and-fern");
  await expect(home(page)).toHaveCount(0);
  await shoot(page, "not-found-free");
  await claim(page).click();
  await expect(page).toHaveURL((url) => url.pathname === "/signup" && url.search.includes("willow-and-fern"));
});

test("PAGE-2: a deleted page's name gets S25 and isn't offered", async ({ page }) => {
  test.setTimeout(60_000);
  const id = await account({ handle: "gone-for-good", name: "Gone", bio: "Was here." });
  await open(page, "/gone-for-good");
  await expect(heading(page)).toHaveText("Gone");
  await removePage(id);
  write("retire", "gone-for-good");
  await notOffered(page, "gone-for-good");
  await expect(page.locator("main")).not.toContainText(/deleted|taken|used/i); // nobody learns there was a page
  await shoot(page, "not-found-deleted");
});

test("PAGE-2: a held name, and one that reads like it, get S25 and aren't offered", async ({ page }) => {
  for (const handle of ["instagram", "1nstagram", "nasa"]) await notOffered(page, handle);
});

test("PAGE-2: a reserved name gets S25 and isn't offered", async ({ page }) => {
  for (const handle of ["settings", "pricing", "dashboard"]) await notOffered(page, handle); // no screen has any of these addresses in any story
});

test("PAGE-2: a name that breaks the handle rules gets S25 and isn't offered", async ({ page }) => {
  for (const handle of ["ab", "x".repeat(31), "two--dashes"]) await notOffered(page, handle);
});

// PAGE-3's list (docs/app/stories.md, "Checks that grow"). The paused page is R2.25's: it needs profiles.suspended_at, which this story can't
// add (db.test.ts lists the table's columns). The day the column is there, the paused page is checked here too, with no edit.
const agents = {
  Safari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
  Chrome: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};
async function visitor(browser: Browser, userAgent: string) {
  const context = await browser.newContext({ userAgent });
  await context.route((url) => url.host !== new URL(base).host, (r) => r.abort()); // never leaves this machine
  return { context, page: await context.newPage() };
}
const beacon = (page: Page) => page.waitForResponse((r) => r.url().endsWith("/api/hit"));

for (const [who, userAgent] of Object.entries(agents))
  test(`PAGE-3: on ${who}'s user agent, a page, the 404 and the paused page set no cookie, store nothing and ask no other host`, async ({ browser }) => {
    const paused = `paused-${who.toLowerCase()}`;
    const canPause = await makePage({ handle: paused, name: "Paused", bio: "", time_zone: "UTC", suspended_at: new Date() })
      .then(() => true, (e: Error) => { if (/suspended_at/.test(e.message)) return false; throw e; });
    const list = [
      { path: `/${maya.handle}`, status: 200, title: maya.name, counted: true },
      { path: "/nobody-by-this-name", status: 404, title: "No page here" },
      ...(canPause ? [{ path: `/${paused}`, status: 403, title: "This page is paused" }] : []),
    ];
    for (const { path, status, title, counted } of list) {
      const { context, page } = await visitor(browser, userAgent); // a new visitor each time
      const hosts = new Set<string>(), cookies: Promise<string>[] = [];
      page.on("request", (r) => { if (/^(http|ws)/.test(r.url())) hosts.add(new URL(r.url()).host); });
      page.on("response", (r) => cookies.push(r.headerValue("set-cookie").then((c) => (c ? `${r.url()}: ${c}` : ""))));
      const since = Date.now() - 1000, from = `${who.toLowerCase()}-${Date.now()}.test`;
      const view = counted && beacon(page);
      expect((await page.goto(base + path, { referer: `https://${from}/` }))?.status(), path).toBe(status);
      await expect(heading(page)).toHaveText(title);
      if (counted) {
        await view;
        const tap = beacon(page);
        await page.locator("a[data-link]").first().dispatchEvent("click");
        await tap;
        // the visitor's own path ran, not the one a bot gets
        expect((await readHits(ids[maya.handle], since)).filter((h) => h.ref === from).map((h) => h.kind).sort()).toEqual(["click", "view"]);
      }
      await page.waitForLoadState("networkidle");
      expect([...hosts], path).toEqual([new URL(base).host]);
      expect((await Promise.all(cookies)).filter(Boolean), path).toEqual([]);
      expect(await context.cookies(), path).toEqual([]);
      expect(await page.evaluate(async () => ({
        cookie: document.cookie, local: localStorage.length, session: sessionStorage.length, databases: (await indexedDB.databases()).length,
        caches: (await caches.keys()).length, workers: (await navigator.serviceWorker.getRegistrations()).length,
      })), path).toEqual({ cookie: "", local: 0, session: 0, databases: 0, caches: 0, workers: 0 });
      await context.close();
    }
  });

test('PAGE-5: every link a creator added carries rel="noopener nofollow ugc"', async ({ page }) => {
  for (const [at, count] of [[`/${maya.handle}`, maya.links.length], [`/${theo.handle}`, theo.links.length], [`/${ownerHandle}`, 3], ["/", 3]] as const) {
    await open(page, at);
    expect(await page.locator("a[data-link]").evaluateAll((all) => all.map((a) => a.getAttribute("rel"))), at).toEqual(Array(count).fill("noopener nofollow ugc"));
  }
});

// Every hit from one visitor's referring site, or a scan, by the page it is stored for.
async function hitsSince(since: number, ref: string) {
  const all: Record<string, string[]> = {};
  for (const [who, id] of [["operator", (await profileByHandle(ownerHandle))!.id], ["maya", ids[maya.handle]], ["theo", ids[theo.handle]]] as const)
    all[who] = (await readHits(id, since)).filter((h) => h.ref === ref).map((h) => (h.link ? `${h.kind} ${h.link}` : h.kind)).sort();
  return all;
}

test("STAT-1: a visit to each of two pages, and to a QR code's address, counts for that page alone", async ({ browser }) => {
  const { context, page } = await visitor(browser, agents.Chrome);
  const since = Date.now() - 1000, from = `visits-${Date.now()}.test`;
  for (const at of [`/${maya.handle}`, `/${theo.handle}`, "/", `/${maya.handle}`]) {
    const stored = beacon(page);
    await page.goto(base + at, { referer: `https://${from}/` });
    expect((await stored).status(), at).toBe(204);
  }
  expect(await hitsSince(since, from)).toEqual({ operator: ["view"], maya: ["view", "view"], theo: ["view"] });
  const scan = beacon(page);
  await page.goto(`${base}/${theo.handle}?qr`);
  expect((await scan).status()).toBe(204);
  expect(await hitsSince(since, "QR code")).toEqual({ operator: [], maya: [], theo: ["view"] });
  await context.close();
});

test("STAT-1: a tap counts for its own page and link; a tap naming another page's link stores nothing", async ({ browser }) => {
  const { context, page } = await visitor(browser, agents.Safari);
  // the taps carry the referring site too, so they can be told from other tests' hits
  const since = Date.now() - 1000, from = `taps-${Date.now()}.test`;
  const view = beacon(page);
  await page.goto(`${base}/${maya.handle}`, { referer: `https://${from}/` });
  await view;
  const link = page.locator("a[data-link]").nth(1);
  const tap = beacon(page);
  await link.dispatchEvent("click");
  expect((await tap).status()).toBe(204);
  const mine = { operator: [], maya: [`click ${linkIds[maya.handle][1]}`, "view"], theo: [] };
  expect(await hitsSince(since, from)).toEqual(mine);
  await link.evaluate((a, id) => { a.dataset.link = id; }, String(linkIds[theo.handle][0]));
  const stray = beacon(page);
  await link.dispatchEvent("click");
  await stray; // answered, whatever it said, so anything it stored is there to see
  expect(await hitsSince(since, from)).toEqual(mine);
  await context.close();
});
