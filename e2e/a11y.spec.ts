import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { cookie, shared } from "./owner.ts";

// The spec's accessibility gate: no axe violations on any page, in every size and scheme.
for (const path of ["/", "/login", "/login?error=AccessDenied", "/admin/stats", "/qr"]) {
  test(`axe finds nothing on ${path}`, async ({ page }) => {
    if (path === "/admin/stats") await page.context().addCookies([cookie(shared)]);
    await page.goto(path);
    await page.waitForTimeout(1900); // the entrance settles, so contrast is measured at rest
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
