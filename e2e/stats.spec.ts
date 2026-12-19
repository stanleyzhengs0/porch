import { test, expect } from "@playwright/test";

// Headless Chrome says "HeadlessChrome" and is rightly dropped as a bot; these tests visit as a real Mac would.
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const owner = { httpCredentials: { username: "owner", password: "e2e" }, userAgent: mac };

test("stats needs the password", async ({ request }) => {
  expect((await request.get("/stats")).status()).toBe(401);
  const wrong = await request.get("/stats", { headers: { authorization: `Basic ${btoa("owner:nope")}` } });
  expect(wrong.status()).toBe(401);
});

test("the hit endpoint refuses anything but a view or a click on our links", async ({ request }) => {
  expect((await request.post("/api/hit", { data: { kind: "click", link: "evil" } })).status()).toBe(400);
  expect((await request.post("/api/hit", { data: "nonsense" })).status()).toBe(400);
});

test.describe(() => {
  test.use(owner);

  test("a view and a click land in stats, with where the visitor came from", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    const from = `https://e2e-${Date.now()}.test/`;
    await page.context().route(/youtube\.com/, (r) => r.fulfill({ body: "youtube" })); // never leave for the real site
    await page.goto("/", { referer: from });
    const before = await clicksOf(page, "YouTube");
    await page.goto("/", { referer: from });
    const tab = page.waitForEvent("popup");
    await page.getByRole("link", { name: /YouTube/ }).click();
    await (await tab).close();
    await expect.poll(() => clicksOf(page, "YouTube")).toBe(before + 1);
    await expect(page.getByRole("listitem").filter({ hasText: new URL(from).hostname })).toContainText("2");
  });

  test("bots aren't counted", async ({ request }, info) => {
    test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
    const from = `https://bot-${Date.now()}.test/`;
    await request.post("/api/hit", { data: { kind: "view", ref: from }, headers: { "user-agent": "Googlebot/2.1" } });
    const res = await request.get("/stats?days=30");
    expect(await res.text()).not.toContain(new URL(from).hostname);
  });

  test("screenshot of stats for QA", async ({ page }, info) => {
    await page.goto("/", { referer: "https://l.instagram.com/" });
    await page.goto("/stats");
    await expect(page.getByRole("heading", { name: "Stats" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `e2e/shots/stats-${info.project.name}.png`, fullPage: true });
  });
});

async function clicksOf(page: import("@playwright/test").Page, label: string) {
  await page.goto("/stats");
  const row = page.getByRole("region", { name: "Links" }).getByRole("listitem").filter({ hasText: label });
  return Number(await row.locator(".num b").textContent());
}
