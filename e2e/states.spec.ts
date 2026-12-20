// #18: the page's states, each on a server of its own (playwright.config.ts): no links, long text, no profile, no database.
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { porch } from "../src/config/porch";

const at = { empty: "http://localhost:3102", long: "http://localhost:3103", bare: "http://localhost:3104", down: "http://localhost:3101" };

async function settle(page: Page, shot: string, project: string) {
  await page.waitForTimeout(900); // the entrance settles, so contrast is measured at rest
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `e2e/shots/${shot}-${project}.png`, fullPage: true });
}

test("no visible links: the Polaroid, name, bio and porch light, and no list", async ({ page }, info) => {
  await page.goto(at.empty);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(porch.name);
  await expect(page.getByText(porch.bio)).toBeVisible();
  await expect(page.getByRole("img", { name: porch.portrait.alt })).toBeVisible();
  await expect(page.getByTestId("porch-light")).toContainText("for me");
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
  const html = await res!.text();
  for (const word of ["ECONNREFUSED", "postgres", "DATABASE_URL", "localhost:1", "at async", ".ts:", "Error:"]) expect(html, word).not.toContain(word);
  await settle(page, "error", info.project.name);
});

test("a 60-character bio and a 40-character link line wrap inside the column at 390 px", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "the phone's width is the one that wraps");
  await page.goto(at.long);
  const bio = page.locator(".bio");
  expect((await bio.textContent())!.length).toBe(60);
  const line = page.getByRole("list").getByRole("link").first().locator(".name span");
  expect((await line.textContent())!.length).toBe(40);
  // the column is main's content box: its padding is the gutter, and nothing may run into it
  const col = await page.locator("main").evaluate((m) => {
    const r = m.getBoundingClientRect(), s = getComputedStyle(m);
    return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
  });
  for (const box of [await bio.boundingBox(), await line.boundingBox(), await page.getByRole("list").getByRole("link").first().boundingBox()])
    expect(box!.x >= col.left - 0.5 && box!.x + box!.width <= col.right + 0.5).toBe(true);
  expect((await bio.boundingBox())!.height).toBeGreaterThan(30); // it wrapped onto a second line
  await settle(page, "long", info.project.name);
});

test("a mistyped path on a seeded site: 404, with a link back to the page", async ({ page }, info) => {
  const res = await page.goto("/youtub");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing here");
  await expect(page.getByRole("link", { name: `Go to ${porch.name}’s page` })).toHaveAttribute("href", "/");
  await settle(page, "notfound-seeded", info.project.name);
});
