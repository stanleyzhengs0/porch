// OPS-1, for the desk as R2.3 leaves it: anyone but the operator gets the plain 404, title and all; the operator's rows are readable on a phone.
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { cookie, ownerSession, signedIn } from "./owner.ts";

test("a signed-out visitor and another account get the plain 404 at /ops", async ({ page, context }) => {
  await page.goto("/no-such-page/at-all");
  const title = await page.title();
  for (const token of [undefined, await ownerSession(randomUUID(), "777001")]) {
    if (token) await context.addCookies([cookie(token)]);
    expect((await page.goto("/ops"))?.status()).toBe(404);
    await expect(page).toHaveTitle(title);
  }
});

test.describe("the operator", () => {
  test.use(signedIn);
  test("a desk row is never cut short", async ({ page }) => {
    expect((await page.goto("/ops"))?.status()).toBe(200);
    await expect(page).toHaveTitle(/Desk/);
    // the row as page.tsx writes it, so this needs no bounce another test could see
    const cut = await page.evaluate(() => {
      const ul = document.createElement("ul");
      ul.className = "tally";
      ul.innerHTML = '<li><span class="src"><b>a-thirty-character-long-handle</b> · address bounced</span><span class="none">Dec 29, 10:06 PM UTC</span></li>';
      document.querySelector("main.desk")!.append(ul);
      const src = ul.querySelector(".src")!;
      return src.scrollWidth > src.clientWidth;
    });
    expect(cut).toBe(false);
  });
});
