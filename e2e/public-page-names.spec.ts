// R2.7 QA (#66): names in any script, on the page and on the share card, which asks no other host for the letters it lacks.
// Its own server, whose fetch hangs for any other host, and its own database; one project.
import { test, expect } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { close } from "../src/db/index.ts";
import { end, makePage } from "../src/db/testing.ts";
import { ownerGitHubId } from "./owner.ts";

const base = "http://localhost:3143", shared = process.env.DATABASE_URL!;
const own = Object.assign(new URL(shared), { pathname: "/porch_e2e_names" }).href;
const offline = `data:text/javascript,${encodeURIComponent('const f = globalThis.fetch; globalThis.fetch = (u, o) => /^https?:..(localhost|127\\.)/.test(String(u?.url ?? u)) || !/^http/.test(String(u?.url ?? u)) ? f(u, o) : new Promise(() => {});')}`;
let server: ChildProcess | undefined;
const people = [["elodie", "Élodie"], ["emoji", "🎨 Maya"], ["sara", "שרה"], ["zhanna", "Жанна"], ["long-name", "M".repeat(60)],
  ["every-letter", String.fromCodePoint(...Array.from({ length: 0x17f - 0x20 }, (_, i) => 0x21 + i).filter((c) => c < 0x7f || c > 0xa0)) + String.fromCodePoint(...Array.from({ length: 0x60 }, (_, i) => 0x400 + i)) + "Ґґ–—‘’“”•…"]] as const;

test.beforeAll(async () => {
  test.skip(test.info().project.name !== "desktop-light", "one project: it has its own port and database");
  test.setTimeout(120_000);
  const env = { ...process.env, DATABASE_URL: own, PORCH_URL: base, PORCH_FAKES: "http://127.0.0.1:3190", PORCH_OPEN: "1", HANDLE_HASH_KEY: "k".repeat(32), AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0",
    AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId, NODE_OPTIONS: `--import=${offline}` };
  execFileSync(process.execPath, ["src/db/fresh.ts"], { env: { ...env, NODE_OPTIONS: "" }, stdio: ["ignore", "ignore", "inherit"] });
  process.env.DATABASE_URL = own;
  await end(); await close();
  for (const [handle, name] of people) {
    await makePage({ handle, name, bio: handle === "long-name" ? "W".repeat(160) : "Pots 🏺, thrown slowly.", time_zone: "UTC" });
    if (handle !== "long-name" && handle !== "every-letter") execFileSync(process.execPath, ["src/db/public-page.test.ts", "photo", handle, ""], { env: { ...env, NODE_OPTIONS: "" }, stdio: ["ignore", "ignore", "inherit"] }); // no photo
  }
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3143"], { env, detached: true, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/me.jpg`).then((r) => r.ok, () => false), { timeout: 60_000 }).toBe(true);
});
test.afterAll(async () => {
  process.env.DATABASE_URL = shared;
  await end(); await close();
  if (server) try { process.kill(-server.pid!); } catch {}
});

for (const [handle] of people) test(`the share card of ${handle} is a picture, with no outside service to ask`, async ({ request }) => {
  const res = await request.get(`${base}/${handle}/opengraph-image`, { timeout: 10_000 });
  expect(res.status()).toBe(200);
  const png = await res.body();
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  await test.info().attach(handle, { body: png, contentType: "image/png" });
  (await import("node:fs")).writeFileSync(`e2e/shots/card-${handle}.png`, png);
});

test("an accented capital is in the hand lettering, not a stand-in font", async ({ page }) => {
  await page.goto(`${base}/elodie`);
  await expect(page.locator(".letter")).toHaveText("É");
  const drawn = await page.evaluate(async () => {
    await document.fonts.load("100px Hand", "É");
    const c = document.createElement("canvas").getContext("2d")!;
    const wide = (letter: string, other: string) => { c.font = `100px Hand, ${other}`; return c.measureText(letter).width; };
    return [..."MÉŁÑŽΔ7"].filter((l) => wide(l, "monospace") !== wide(l, "serif")); // the stand-in shows through only where Hand has no such letter
  });
  expect(drawn).toEqual([]);
});

test("the font's licence is served beside it", async ({ request }) => {
  const res = await request.get(`${base}/hand.ofl.txt`);
  expect(res.status()).toBe(200);
  expect(await res.text()).toMatch(/Copyright 2015 Google[^]*SIL OPEN FONT LICENSE/);
});

test("S25 offers a free name whose dash arrived encoded", async ({ page }) => {
  await page.goto(`${base}/free%2Dname`);
  await expect(page.getByRole("link", { name: "Claim free-name" })).toHaveAttribute("href", "/signup?handle=free-name");
});

test("the longest name and bio stay inside the share card", async ({ page }) => {
  await page.goto(`${base}/long-name`);
  const inked = await page.evaluate(async () => {
    const bmp = await createImageBitmap(await (await fetch("/long-name/opengraph-image")).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext("2d")!;
    c.drawImage(bmp, 0, 0);
    const dark = (x: number, y: number, w: number, h: number) => { const d = c.getImageData(x, y, w, h).data; for (let i = 0; i < d.length; i += 4) if (d[i] < 200) return true; return false; };
    return { top: dark(0, 0, 1200, 24), bottom: dark(0, 606, 1200, 24), right: dark(1160, 0, 40, 630), text: dark(580, 24, 560, 580) };
  });
  expect(inked).toEqual({ top: false, bottom: false, right: false, text: true });
});
