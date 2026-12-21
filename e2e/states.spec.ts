// #18: the page's states, each on a server of its own (playwright.config.ts): no links, long text, no profile, no database.
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { porch } from "../src/config/porch";
import { unlikeConfig as them, unlikeLink as theirs } from "../src/db/states.ts";

const at = { empty: "http://localhost:3102", long: "http://localhost:3103", bare: "http://localhost:3104", down: "http://localhost:3101" };

async function settle(page: Page, shot: string, project: string) {
  await page.waitForTimeout(1900); // the entrance settles (the arrow last), so contrast is measured at rest
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `e2e/shots/${shot}-${project}.png`, fullPage: true });
}

test("no visible links: the Polaroid, name and bio, and no list", async ({ page }, info) => {
  await page.goto(at.empty);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(porch.name);
  await expect(page.getByText(porch.bio)).toBeVisible();
  await expect(page.getByRole("img", { name: porch.portrait.alt })).toBeVisible();
  await expect(page.getByRole("list")).toHaveCount(0);
  await expect(page.locator("main > *")).toHaveCount(2); // the Polaroid and who: no empty box after them
  await settle(page, "empty", info.project.name);
});

test("no profile: 404 with the not-found screen, not a crash", async ({ page }, info) => {
  const res = await page.goto(at.bare);
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing here");
  await expect(page.getByRole("link")).toHaveCount(0); // "/" is the page that's missing, so nothing to go back to
  await settle(page, "notfound", info.project.name);
});

test("no database: 500 with a short screen in the page's look, no stack or database text", async ({ page }, info) => {
  const res = await page.goto(at.down);
  expect(res!.status()).toBe(500);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Something went wrong.");
  await expect(page.getByText("Try again in a minute.")).toBeVisible();
  // the server's response and the screen as the browser drew it (error.tsx renders on the client, so it's only in the second)
  for (const [where, html] of [["response", await res!.text()], ["screen", await page.content()]])
    for (const word of ["ECONNREFUSED", "postgres", "DATABASE_URL", "localhost:1", "at async", ".ts:", "Error:"]) expect(html, `${word} in the ${where}`).not.toContain(word);
  await settle(page, "error", info.project.name);
});

test("a 60-character bio and a 40-character handle wrap inside the column at 390 px", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "the phone's width is the one that wraps");
  await page.goto(at.long);
  const bio = page.locator(".bio");
  expect((await bio.textContent())!.length).toBe(60);
  const handle = page.getByRole("list").getByRole("link").first().locator(".name span");
  expect((await handle.textContent())!.length).toBe(40);
  // the column is main's content box: its padding is the gutter, and nothing may run into it
  const col = await page.locator("main").evaluate((m) => {
    const r = m.getBoundingClientRect(), s = getComputedStyle(m);
    return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
  });
  for (const box of [await bio.boundingBox(), await handle.boundingBox(), await page.getByRole("list").getByRole("link").first().boundingBox()])
    expect(box!.x >= col.left - 0.5 && box!.x + box!.width <= col.right + 0.5).toBe(true);
  expect((await bio.boundingBox())!.height).toBeGreaterThan(30); // it wrapped onto a second line
  await settle(page, "long", info.project.name);
});

test("a mistyped path on a seeded site: 404, with a link back to the page", async ({ page }, info) => {
  const res = await page.goto("/youtub");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing here");
  await expect(page.getByRole("link", { name: "Back to the page" })).toHaveAttribute("href", "/");
  await settle(page, "notfound-seeded", info.project.name);
});

test("every field the page shows comes from the database, not the config", async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop-light", "data, not layout: one project is enough");
  await page.goto(at.long);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(them.name);
  await expect(page.getByRole("img", { name: them.portraitAlt })).toBeVisible();
  const portrait = page.locator(".slot img");
  await expect(portrait).toHaveAttribute("src", new RegExp(encodeURIComponent(them.portrait)));
  expect(await portrait.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  const links = page.getByRole("list").getByRole("link");
  await expect(links).toHaveCount(3);
  for (const [i, handle] of [theirs.handle, theirs.handle, ""].entries()) {
    await expect(links.nth(i).locator(".name > *")).toHaveText([theirs.label, handle]);
    await expect(links.nth(i)).toHaveAccessibleName(handle ? `${theirs.label}, ${handle}` : theirs.label); // no handle, no comma
    await expect(links.nth(i)).toHaveAttribute("href", theirs.url);
  }
  await expect(page).toHaveTitle(them.name);
  const meta = (key: string) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).first().getAttribute("content");
  expect(await meta("description")).toBe(them.bio);
  for (const key of ["og:title", "twitter:title"]) expect(await meta(key)).toBe(them.name);
  for (const key of ["og:description", "twitter:description"]) expect(await meta(key)).toBe(them.bio);
  // the share card is drawn from the profile too: this one's differs from the config profile's
  const card = async (base: string) => Buffer.from(await (await request.get(`${base}/opengraph-image`)).body());
  expect((await card(at.long)).equals(await card("http://localhost:3100"))).toBe(false);
});
