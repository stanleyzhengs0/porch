// BRAND-1: the screens take the name from src/lib/brand.ts and the address from PORCH_URL; none writes the old name or another address.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop-light", "text, not looks: one project is enough"));

const brand = readFileSync(new URL("../src/lib/brand.ts", import.meta.url), "utf8");
const pages = ["/", "/stanleyzheng", "/qr", "/login", "/login?error=AccessDenied", "/nothing-here"];

test("brand.ts names the product Outro at outro.link", () => {
  expect(brand).toContain('"Outro"');
  expect(brand).toContain("outro.link");
});

test("every page's built HTML is free of the old name, and gives its address from PORCH_URL", async ({ request }) => {
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    expect(html, path).not.toMatch(/\bPorch\b|porch\.link/);
    expect(html, path).not.toContain("outro.link"); // this server's PORCH_URL is http://localhost:3100
  }
  expect(await (await request.get("/qr")).text()).toContain("localhost:3100/");
});

test("the sign-in screen names the product from brand.ts", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("body")).toContainText("Outro");
  await expect(page.locator("body")).not.toContainText("Porch");
});
