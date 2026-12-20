import { test, expect } from "@playwright/test";
import { porch } from "../src/config/porch";
import { porchLight } from "../src/lib/porch-light";
import { close, firstProfileId, readLinks, readProfile } from "../src/db/index.ts";

test.afterAll(close);

test("shows the first profile and its links from the database, each opening its platform", async ({ page }) => {
  const id = (await firstProfileId())!;
  const [me, rows] = [(await readProfile(id))!, await readLinks(id)];
  expect(me.name).toBe(porch.name); // the seed's
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(me.name);
  await expect(page.getByText(me.bio)).toBeVisible();
  await expect(page.getByRole("img", { name: me.portraitAlt })).toBeVisible();
  await expect(page.locator(".sig")).toHaveText(me.signature);
  const links = page.getByRole("list").getByRole("link");
  await expect(links).toHaveCount(rows.length);
  for (const [i, l] of rows.entries()) {
    await expect(links.nth(i)).toHaveAttribute("href", l.url);
    await expect(links.nth(i)).toHaveAttribute("target", "_blank");
    await expect(links.nth(i)).toHaveAccessibleName(`${l.label}, ${l.handle}, ${l.line}`, { ignoreCase: false });
    await expect(links.nth(i).locator(".mark svg")).toHaveCount(1);
    expect((await links.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(56);
  }
});

test("the title, description and share cards come from the profile", async ({ page, request }) => {
  const me = (await readProfile((await firstProfileId())!))!;
  await page.goto("/");
  await expect(page).toHaveTitle(me.name);
  const meta = (key: string) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).first().getAttribute("content");
  expect(await meta("description")).toBe(me.bio);
  for (const key of ["og:title", "twitter:title"]) expect(await meta(key)).toBe(me.name);
  for (const key of ["og:description", "twitter:description"]) expect(await meta(key)).toBe(me.bio);
  for (const key of ["og:image", "twitter:image"]) {
    const res = await request.get(new URL((await meta(key))!).pathname);
    expect(res.headers()["content-type"]).toBe("image/png");
  }
});

test("the links sit above the fold and nothing overflows sideways", async ({ page }) => {
  await page.goto("/");
  const last = (await page.getByRole("list").getByRole("link").last().boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the porch light says the owner's time, in the profile's time zone", async ({ page }) => {
  const before = new Date();
  await page.goto("/");
  const light = page.getByTestId("porch-light");
  await expect(light).toHaveText(/Porch light’s (on|off) · \d{1,2}:\d\d\s?[ap]m for me/);
  const shown = (await light.textContent())!.trim();
  // the seed's time zone; either side of the load, in case the minute turned
  expect([porchLight(before, porch.timeZone).words, porchLight(new Date(), porch.timeZone).words]).toContain(shown);
});

test("share copies the link where there is no share sheet", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await page.goto("/");
  await page.getByRole("button", { name: "Share this page" }).click();
  await expect(page.getByRole("status")).toHaveText("Link copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
});

test("reduced motion shows everything at once", async ({ browser }, info) => {
  const page = await browser.newPage({ ...info.project.use, reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("list").getByRole("link").first()).toHaveCSS("opacity", "1");
  await page.close();
});

test("the share card is an image", async ({ request }) => {
  const res = await request.get("/opengraph-image");
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toBe("image/png");
});

// The QA agent grades these against SPEC.md and mocks/a.
test("screenshot for QA", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByTestId("porch-light")).toContainText("for me");
  await page.waitForTimeout(900); // the entrance settles
  await page.screenshot({ path: `e2e/shots/${info.project.name}.png`, fullPage: true });
});
