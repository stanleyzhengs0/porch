import { test, expect } from "@playwright/test";
import { porch } from "../src/config/porch";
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
  await expect(page.locator(".slot img")).toHaveAttribute("src", new RegExp(encodeURIComponent(me.portrait)));
  const links = page.getByRole("list").getByRole("link");
  await expect(links).toHaveCount(rows.length);
  for (const [i, l] of rows.entries()) {
    await expect(links.nth(i)).toHaveAttribute("href", l.url);
    await expect(links.nth(i)).toHaveAttribute("target", "_blank");
    await expect(links.nth(i)).toHaveAccessibleName(`${l.label}, ${l.handle}`, { ignoreCase: false });
    await expect(links.nth(i).locator(".name > *")).toHaveText([l.label, l.handle]);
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

test("the settled words: the bio, and each link read as its name and handle (#38)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".bio")).toHaveText("Software Engineer addicted to coffee and filming my life");
  const links = page.getByRole("list").getByRole("link");
  for (const [i, [name, url]] of [["YouTube, @stanley_zheng", "https://www.youtube.com/@stanley_zheng"], ["TikTok, @stanley_zheng", "https://www.tiktok.com/@stanley_zheng"],
    ["Instagram, @stanleyzhengss", "https://www.instagram.com/stanleyzhengss/"]].entries()) {
    await expect(links.nth(i)).toHaveAccessibleName(name, { ignoreCase: false });
    await expect(links.nth(i)).toHaveAttribute("href", url);
  }
});

test("About me: hidden from screen readers, no link, clear of the photo, at least 3:1 on what's behind it (#38)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // at rest
  await page.goto("/");
  const words = page.locator(".scribble");
  await expect(words.locator(".words path")).toBeVisible();
  // drawn, not typed: no font of its own to wait for, so the words and the arrow always come together
  expect(await page.evaluate(() => [...document.fonts].map((f) => f.family).filter((f) => !/^"?Geist/.test(f)))).toEqual([]);
  expect(await words.evaluate((e) => [!!e.closest('[aria-hidden="true"]'), !!e.closest("a, button")])).toEqual([true, false]);
  const { on, box, slot, frame } = await words.evaluate((e) => {
    const lum = (css: string) => {
      const [r, g, b] = css.match(/[\d.]+/g)!.map((v) => (+v / 255 <= 0.04045 ? +v / 255 / 12.92 : ((+v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const polaroid = document.querySelector(".polaroid")!, rect = (x: Element) => x.getBoundingClientRect().toJSON() as DOMRect;
    const inks = [getComputedStyle(e.querySelector(".words path")!).fill, getComputedStyle(e.querySelector(".arrow path")!).stroke];
    const on = inks.flatMap((c) => [polaroid, document.body].map((b) => {
      const [hi, lo] = [lum(c), lum(getComputedStyle(b).backgroundColor)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    }));
    return { on, box: rect(e), slot: rect(document.querySelector(".slot")!), frame: rect(polaroid) };
  });
  expect(on).toHaveLength(4);
  for (const ratio of on) expect(ratio).toBeGreaterThanOrEqual(3);
  if (page.viewportSize()!.width < 700) { // in the bottom strip
    expect(box.top).toBeGreaterThan(slot.bottom);
    expect(box.bottom).toBeLessThanOrEqual(frame.bottom);
  } else { // beside the Polaroid
    expect(box.left).toBeGreaterThan(slot.right);
    expect(box.right).toBeGreaterThan(frame.right + 100);
  }
});

test("the arrow draws itself in; with reduced motion it is simply there (#38)", async ({ page }) => {
  const arrow = page.locator(".arrow path");
  // back to before the entrance, then in again: what the arrow does then
  const replay = () => arrow.evaluate((path) => {
    const root = document.documentElement.classList;
    root.remove("in");
    document.getAnimations().forEach((a) => a.finish());
    const before = getComputedStyle(path).strokeDashoffset;
    root.add("in");
    return { before, drawing: path.getAnimations().some((a) => (a as CSSTransition).transitionProperty === "stroke-dashoffset") };
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bin\b/);
  expect(await replay()).toEqual({ before: "1px", drawing: true });
  await expect(arrow).toHaveCSS("stroke-dashoffset", "0px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bin\b/);
  expect(await replay()).toEqual({ before: "0px", drawing: false });
  await expect(page.locator(".scribble")).toHaveCSS("opacity", "1");
});

test("nothing overflows sideways at 320 px, or at 700 where About me moves beside the Polaroid (#38)", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "it sets its own widths");
  await page.goto("/");
  for (const width of [320, 700]) {
    await page.setViewportSize({ width, height: 700 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} px`).toBeLessThanOrEqual(width);
  }
  // a name or bio with nowhere to break wraps too
  await page.setViewportSize({ width: 320, height: 700 });
  for (const part of ["h1", ".bio"]) {
    await page.locator(part).evaluate((e) => { e.textContent = "W".repeat(40); });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), part).toBeLessThanOrEqual(320);
  }
});

test("share copies the link where there is no share sheet", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await page.goto("/");
  await page.getByRole("button", { name: "Share this page" }).click();
  await expect(page.getByRole("status")).toHaveText("Link copied");
  // nothing drawn over it: every point of the message, corners aside, is the message's own (it ignores the pointer, so hit-testing needs that back)
  await expect(page.getByRole("status")).toHaveCSS("opacity", "1");
  expect(await page.getByRole("status").evaluate((m) => {
    m.style.pointerEvents = "auto";
    const { left, top, right, bottom, width, height } = m.getBoundingClientRect();
    if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) return ["off screen"];
    return [.15, .3, .5, .7, .85].flatMap((x) => [.1, .5, .9].map((y) => document.elementFromPoint(left + width * x, top + height * y)!))
      .filter((e) => e !== m).map((e) => e.outerHTML.slice(0, 60));
  })).toEqual([]);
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
  await page.waitForTimeout(1900); // the entrance settles, the arrow last
  await page.screenshot({ path: `e2e/shots/${info.project.name}.png`, fullPage: true });
});
