// #13: the QR code the owner shows in person, at /qr.
import { test, expect, type Browser, type Page } from "@playwright/test";
import { signedIn } from "./owner.ts";
import { porch } from "../src/config/porch";
import { close, firstProfileId, readProfile } from "../src/db/index.ts";

test.afterAll(close);

const target = `http://localhost:3100/${porch.handle}?qr`; // PORCH_URL on the test server (playwright.config.ts), the owner's page (#52), and the marker
const shown = `localhost:3100/${porch.handle}`;

// What a phone's camera does with the screen: jsQR reads the screenshot, dark modules on light only (no inverted reading).
async function decode(browser: Browser, png: Buffer) {
  const page = await browser.newPage();
  await page.addScriptTag({ path: "node_modules/jsqr/dist/jsQR.js" });
  const text = await page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const g = new OffscreenCanvas(img.width, img.height).getContext("2d")!;
    g.drawImage(img, 0, 0);
    const { data, width, height } = g.getImageData(0, 0, img.width, img.height);
    return (window as unknown as { jsQR: (d: Uint8ClampedArray, w: number, h: number, o: object) => { data: string } | null })
      .jsQR(data, width, height, { inversionAttempts: "dontInvert" })?.data ?? null;
  }, png.toString("base64"));
  await page.close();
  return text;
}

const shot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ path });
};

test("a decoder reads the code from the screen, light and dark: dark modules on a light ground", async ({ page, browser }, info) => {
  await page.goto("/qr");
  const ground = await page.getByRole("img", { name: /QR code/ }).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(ground).toBe("rgb(255, 255, 255)"); // white in dark mode too
  expect(await decode(browser, await shot(page, `e2e/shots/qr-${info.project.name}.png`))).toBe(target);
});

test("the name and the address under the code, and the code's text alternative names the address", async ({ page }) => {
  const me = (await readProfile((await firstProfileId())!))!;
  await page.goto("/qr");
  const code = page.getByRole("img", { name: `QR code for ${shown}` });
  await expect(code).toBeVisible();
  const name = page.getByRole("heading", { level: 1, name: me.name });
  const address = page.getByText(shown, { exact: true });
  await expect(name).toBeVisible();
  await expect(address).toBeVisible();
  const [c, n, a] = [await code.boundingBox(), await name.boundingBox(), await address.boundingBox()];
  expect(n!.y).toBeGreaterThanOrEqual(c!.y + c!.height);
  expect(a!.y).toBeGreaterThanOrEqual(n!.y + n!.height);
});

for (const colorScheme of ["light", "dark"] as const)
  test.describe(() => {
    test.use({ viewport: { width: 320, height: 568 }, colorScheme });
    test(`fits a 320 px phone without scrolling, ${colorScheme}`, async ({ page, browser }, info) => {
      test.skip(!info.project.name.startsWith("phone"), "its own viewport; once per scheme");
      await page.goto("/qr");
      expect(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight])).toEqual([true, true]);
      await expect(page.getByText(shown, { exact: true })).toBeInViewport({ ratio: 1 });
      expect(await decode(browser, await shot(page, `e2e/shots/qr-320-${colorScheme}.png`))).toBe(target);
    });
  });

test("kept out of search, and the marked address's canonical is the plain page", async ({ page }) => {
  await page.goto("/qr");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto(`/${porch.handle}?qr`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `http://localhost:3100/${porch.handle}`);
});

test("the Home Screen tags are /qr's alone, and its icon is a PNG", async ({ page }) => {
  const homeScreen = 'link[rel="apple-touch-icon"], meta[name^="apple-mobile-web-app"], meta[name="mobile-web-app-capable"]';
  await page.goto("/");
  await expect(page.locator(homeScreen)).toHaveCount(0);
  await page.goto("/qr");
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "QR code");
  const icon = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  const res = await page.request.get(icon!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
});

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

test("a visit from a scan shows in stats as \"QR code\"", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop-light", "counts are shared by the one test server; count once");
  const qrViews = async () => {
    const stats = await browser.newPage(signedIn);
    await stats.goto("http://localhost:3100/admin/stats");
    const row = stats.getByRole("region", { name: "Where they came from" }).getByRole("listitem").filter({ hasText: /^QR code/ });
    const n = (await row.count()) ? parseInt((await row.locator(".num b").textContent())!) : 0;
    await stats.close();
    return n;
  };
  const before = await qrViews();
  await page.goto("/qr");
  const url = await decode(browser, await page.screenshot());
  expect(url).toBe(target);
  const phone = await browser.newContext({ userAgent: iphone, viewport: { width: 390, height: 844 }, isMobile: true });
  const visitor = await phone.newPage();
  const stored = visitor.waitForResponse((r) => r.url().endsWith("/api/hit") && r.status() === 204);
  await visitor.goto(url!); // a camera app opens the link with no referrer
  await stored;
  await visitor.waitForLoadState("networkidle"); // after hydration too, so React can't put the marker back unseen
  expect(new URL(visitor.url()).search).toBe(""); // the marker leaves the address bar, so a share onward isn't counted as a scan
  await phone.close();
  await expect.poll(qrViews).toBe(before + 1);
});
