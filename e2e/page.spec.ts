import { test, expect } from "@playwright/test";
import { porch } from "../src/config/porch";
import { close, firstProfileId, readLinks, readProfile } from "../src/db/index.ts";

test.afterAll(close);

// #52: share gives the owner's page at /<handle>, from / too, its query and hash kept.
const handleUrl = (at: string) => Object.assign(new URL(at), { pathname: `/${porch.handle}` }).href;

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

// What the browser itself started on this load, element by element: from which values, after how long, for how long,
// held at the start during its delay or not (fill), and how many times.
// Transitions count as well as animations, so this says what a visitor saw, not how it's built.
const recordMotion = () => {
  const ran: Record<string, string> = Object.assign(window, { ran: {} }).ran;
  const parts = [".pin", ".who", ".links li:nth-child(1)", ".links li:nth-child(2)", ".links li:nth-child(3)", ".scribble", ".arrow path"];
  for (const kind of ["animationstart", "transitionstart"])
    addEventListener(kind, (e) => {
      const el = e.target as Element, part = parts.find((p) => el.matches(p));
      if (!part) return;
      const all = el.getAnimations(), { delay, duration, fill, iterations } = all[0].effect!.getTiming();
      const from = Object.assign({}, ...all.map((a) => (a.effect as KeyframeEffect).getKeyframes()[0])) as Record<string, string>;
      ran[part] = `${["opacity", "translate", "strokeDashoffset"].flatMap((k) => (k in from ? [`${k} ${from[k]}`] : [])).join(", ")}; ${delay} + ${duration} ms, ${fill} ×${iterations}`;
    }, true);
};

test("the whole entrance plays on the first load, the arrow drawing itself in, on a fast and a slow connection (#38)", async ({ browser }, info) => {
  for (const [speed, kbps, latency] of [["fast", 0, 0], ["slow 4G", 1500, 560]] as const) {
    const context = await browser.newContext(info.project.use); // a fresh one each time: nothing cached, a true first load
    const page = await context.newPage();
    await page.addInitScript(recordMotion);
    if (kbps) await (await context.newCDPSession(page)).send("Network.emulateNetworkConditions", { offline: false, latency, downloadThroughput: kbps * 125, uploadThroughput: kbps * 125 });
    await page.goto("/");
    await page.waitForTimeout(1900); // the entrance's whole length
    // every style and script came over the network (a cached one reports no bytes transferred), and the page came slowly when it should
    const { files, doc } = await page.evaluate(() => ({
      files: (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).flatMap((r) => {
        const kind = new URL(r.name).pathname.match(/\.(css|js)$/)?.[1];
        return kind ? [{ kind, cached: !r.transferSize, name: r.name }] : [];
      }),
      doc: (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming).responseEnd,
    }));
    for (const kind of ["css", "js"]) expect(files.filter((f) => f.kind === kind).length, `${speed}: ${kind} files`).toBeGreaterThan(0);
    expect(files.filter((f) => f.cached).map((f) => f.name), speed).toEqual([]);
    if (kbps) expect(doc, `${speed}: the page's last byte, ms`).toBeGreaterThanOrEqual(latency); // the emulated latency is a floor, however busy the machine
    expect(await page.evaluate(() => (window as unknown as { ran: unknown }).ran), speed).toEqual({
      ".pin": "opacity 0, translate 0px 18px; 0 + 600 ms, backwards ×1",
      ".who": "opacity 0, translate 0px 18px; 120 + 600 ms, backwards ×1",
      ".links li:nth-child(1)": "opacity 0, translate 0px 18px; 200 + 600 ms, backwards ×1",
      ".links li:nth-child(2)": "opacity 0, translate 0px 18px; 280 + 600 ms, backwards ×1",
      ".links li:nth-child(3)": "opacity 0, translate 0px 18px; 360 + 600 ms, backwards ×1",
      ".scribble": "opacity 0; 500 + 600 ms, backwards ×1",
      ".arrow path": "strokeDashoffset 1px; 700 + 1000 ms, backwards ×1",
    });
    for (const part of [".pin", ".who", ".links li >> nth=2", ".scribble"]) await expect(page.locator(part)).toHaveCSS("opacity", "1");
    await expect(page.locator(".arrow path")).toHaveCSS("stroke-dashoffset", "0px");
    await context.close();
  }
});

test("with reduced motion nothing moves: it is all simply there (#38)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(recordMotion);
  await page.goto("/");
  for (const part of [".pin", ".who", ".links li >> nth=2", ".scribble"]) expect(await page.locator(part).evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  expect(await page.locator(".arrow path").evaluate((e) => getComputedStyle(e).strokeDashoffset)).toBe("0px");
  await page.waitForTimeout(1900);
  expect(await page.evaluate(() => (window as unknown as { ran: unknown }).ran)).toEqual({});
});

test("without JavaScript the page still shows everything (#38)", async ({ browser }, info) => {
  const page = await browser.newPage({ ...info.project.use, javaScriptEnabled: false });
  await page.goto("/");
  for (const part of [".pin", ".who", ".links li >> nth=2", ".scribble"]) await expect(page.locator(part)).toHaveCSS("opacity", "1");
  await expect(page.locator(".arrow path")).toHaveCSS("stroke-dashoffset", "0px");
  await page.close();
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
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(handleUrl(page.url()));
});

// SPEC 10.4: the share swaps only the path for the handle's; the query (utm_*) and the hash stay.
test("share keeps the query and the hash, from / and from the handle's address", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  for (const [at, want] of [
    ["/?utm_source=x#links", `http://localhost:3100/${porch.handle}?utm_source=x#links`],
    [`/${porch.handle}?utm_source=y&ref=z`, `http://localhost:3100/${porch.handle}?utm_source=y&ref=z`],
  ]) {
    await page.goto(at);
    await page.getByRole("button", { name: "Share this page" }).click();
    await expect(page.getByRole("status")).toHaveText("Link copied");
    expect(await page.evaluate(() => navigator.clipboard.readText()), at).toBe(want);
  }
});

// #41: a browser that refuses the clipboard (permission denied, an in-app browser), has none, never answers, or refuses the
// share sheet itself, gets the address to copy by hand.
const noSheet = () => Object.defineProperty(navigator, "share", { value: undefined });
for (const [how, stub] of [
  ["refuses the", () => Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.reject(new DOMException("denied", "NotAllowedError")) })],
  ["has no", () => Object.defineProperty(navigator, "clipboard", { value: undefined })],
  ["never answers the", () => Object.defineProperty(navigator.clipboard, "writeText", { value: () => new Promise(() => {}) })],
  ["refuses the share sheet and the", () => {
    Object.defineProperty(navigator, "share", { value: () => Promise.reject(new DOMException("denied", "NotAllowedError")) });
    Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.reject(new DOMException("denied", "NotAllowedError")) });
  }],
] as const) {
  test(`share shows the address to copy when the browser ${how} clipboard`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (!how.includes("share sheet")) await page.addInitScript(noSheet);
    await page.addInitScript(stub);
    await page.goto("/");
    if (how === "refuses the") await page.waitForTimeout(1900); // the entrance settles, for the screenshot
    const share = page.getByRole("button", { name: "Share this page" });
    await share.press("Enter"); // the keyboard
    await expect(page.getByRole("status")).toHaveText("Copy this link", { timeout: 2500 });
    const field = page.getByRole("textbox", { name: "This page's address" });
    await expect(field).toHaveValue(handleUrl(page.url()));
    await expect(field).toHaveAttribute("readonly", "");
    await expect(field).toBeFocused();
    expect(await field.evaluate((f: HTMLInputElement) => [f.selectionStart, f.selectionEnd])).toEqual([0, handleUrl(page.url()).length]);
    await expect(field).toBeInViewport({ ratio: 1 });
    if (how === "refuses the") {
      await page.waitForTimeout(300); // the message's fade
      await page.screenshot({ path: `e2e/shots/${test.info().project.name}-refused-copy.png` });
    }
    await page.keyboard.press("Escape"); // done with it: focus goes back where it came from
    await expect(share).toBeFocused();
    await expect(field).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("");
    await page.waitForTimeout(100); // a late rejection would land here
    expect(errors).toEqual([]);
  });
}

test("copying the shown address by hand says Link copied", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto("/");
  const share = page.getByRole("button", { name: "Share this page" });
  await share.click();
  await page.getByRole("textbox", { name: "This page's address" }).dispatchEvent("copy"); // as ⌘C or the iOS callout's Copy
  await expect(page.getByRole("status")).toHaveText("Link copied");
  await expect(share).toBeFocused();
  await expect(page.getByRole("textbox", { name: "This page's address" })).toHaveCount(0, { timeout: 500 }); // gone now, not when the message fades
});

test("dismissing the share sheet shows nothing", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: () => Promise.reject(new DOMException("dismissed", "AbortError")) }));
  await page.goto("/");
  await page.getByRole("button", { name: "Share this page" }).click();
  await page.waitForTimeout(300);
  await expect(page.getByRole("status")).toHaveText("");
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("a second press while a copy is pending copies once", async ({ page }) => {
  await page.addInitScript(noSheet);
  await page.addInitScript(() => Object.defineProperty(navigator.clipboard, "writeText", { value: () => { (window as any).asked = ((window as any).asked ?? 0) + 1; return new Promise(() => {}); } }));
  await page.goto("/");
  const share = page.getByRole("button", { name: "Share this page" });
  await share.press("Enter");
  await share.press("Enter");
  await expect(page.getByRole("textbox", { name: "This page's address" })).toBeVisible({ timeout: 2500 });
  expect(await page.evaluate(() => (window as any).asked)).toBe(1);
});

test("where the browser won't focus the field, a tap outside it closes it", async ({ page }) => {
  await page.addInitScript(noSheet);
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  // as iOS may, after the copy failed outside the tap
  await page.addInitScript(() => { const focus = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (!(this instanceof HTMLInputElement)) focus.call(this, o); }; });
  await page.goto("/");
  await page.getByRole("button", { name: "Share this page" }).click();
  const field = page.getByRole("textbox", { name: "This page's address" });
  await expect(field).toBeVisible();
  await expect(field).not.toBeFocused();
  await field.dispatchEvent("pointerdown"); // a tap on the field keeps it (a click would focus it, and blur would close it)
  await expect(field).toBeVisible();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(field).toHaveCount(0);
});

test("a long address shows its start", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(noSheet);
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto(`/?from=${"a".repeat(120)}`);
  await page.getByRole("button", { name: "Share this page" }).click();
  const field = page.getByRole("textbox", { name: "This page's address" });
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(100);
  expect(await field.evaluate((f) => [f.scrollLeft, f.scrollWidth > f.clientWidth])).toEqual([0, true]);
});

test("the field is as wide as its address, not wider", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(noSheet);
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto("/");
  await page.getByRole("button", { name: "Share this page" }).click();
  const field = page.getByRole("textbox", { name: "This page's address" });
  await expect(field).toBeFocused();
  const [width, fits] = await field.evaluate((f: HTMLInputElement) => {
    const css = getComputedStyle(f), ctx = document.createElement("canvas").getContext("2d")!;
    ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    return [f.offsetWidth, ctx.measureText(f.value).width + parseFloat(css.paddingLeft) + parseFloat(css.paddingRight)];
  });
  expect(Math.abs(width - fits)).toBeLessThanOrEqual(24); // size= alone guesses wide in Geist and covers more of the Polaroid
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
