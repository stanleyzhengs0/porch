import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The spec's accessibility gate: no axe violations on either page, in every size and scheme.
for (const path of ["/", "/admin/stats"]) {
  test(`axe finds nothing on ${path}`, async ({ page }) => {
    if (path === "/admin/stats") await page.context().setHTTPCredentials({ username: "owner", password: "e2e" });
    await page.goto(path);
    await page.waitForTimeout(900); // the entrance settles, so contrast is measured at rest
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
