import { test, expect } from "@playwright/test";
import { porch } from "../src/config/porch";

test("shows the owner and every link, each opening its platform", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(porch.name);
  await expect(page.getByText(porch.bio)).toBeVisible();
  const links = page.getByRole("list").getByRole("link");
  await expect(links).toHaveCount(porch.links.length);
  for (const [i, l] of porch.links.entries()) {
    await expect(links.nth(i)).toHaveAttribute("href", l.href);
    await expect(links.nth(i)).toHaveAttribute("target", "_blank");
    await expect(links.nth(i)).toHaveAccessibleName(`${l.label}, ${l.handle}, ${l.says}`, { ignoreCase: false });
    expect((await links.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(56);
  }
});

test("the links sit above the fold and nothing overflows sideways", async ({ page }) => {
  await page.goto("/");
  const last = (await page.getByRole("list").getByRole("link").last().boundingBox())!;
  expect(last.y + last.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the porch light says the owner's time", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("porch-light")).toHaveText(/Porch light’s (on|off) · \d{1,2}:\d\d\s?[ap]m for me/);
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
