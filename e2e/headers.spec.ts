// SYS-5: admin, sign-in and desk pages can't be framed, cached or indexed; every page has a content policy that allows only the app
// itself and youtube-nocookie.com's player. A story that adds a page adds it to `pages` (docs/app/stories.md, "Checks that grow").
import { readdirSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { ownerHandle } from "../src/lib/handle.ts";
import { signedIn } from "./owner.ts";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop-light", "headers don't change with the size: one project is enough"));
test.use(signedIn);

// Every page.tsx under src/app, an address that shows it to the operator, and whether it's an admin, sign-in or desk page.
const pages = [
  { file: "page.tsx", path: "/", closed: false },
  { file: "[handle]/page.tsx", path: `/${ownerHandle}`, closed: false },
  { file: "qr/page.tsx", path: "/qr", closed: false },
  { file: "admin/stats/page.tsx", path: "/admin/stats", closed: true },
  { file: "login/page.tsx", path: "/login", closed: true },
  { file: "ops/page.tsx", path: "/ops", closed: true },
  { file: "signup/page.tsx", path: "/signup", closed: true },
  { file: "login/sent/page.tsx", path: "/login/sent?email=you@example.com", closed: true },
  { file: "login/confirm/page.tsx", path: "/login/confirm", closed: true },
  { file: "welcome/page.tsx", path: "/welcome", closed: true },
];

const player = "https://www.youtube-nocookie.com";
const self = "http://localhost:3100";

const directives = (policy: string | undefined) =>
  new Map((policy ?? "").split(";").map((d) => d.trim().split(/\s+/)).filter(([name]) => name).map(([name, ...sources]) => [name.toLowerCase(), sources]));

// Only the app's own address and keywords, the player in a frame, and GitHub where the sign-in form is sent on to.
function onlyOurs(policy: string | undefined, at: string) {
  expect(policy, `${at} has a content policy`).toBeTruthy();
  const all = directives(policy);
  expect(all.get("default-src"), `${at}: default-src covers whatever isn't named`).toBeDefined();
  for (const [name, sources] of all) {
    if (name === "report-uri" || name === "report-to") continue;
    const script = name.startsWith("script-src") || name === "default-src";
    for (const s of sources) {
      const ok =
        /^'(self|none|strict-dynamic|report-sample|nonce-[^']+|sha(256|384|512)-[^']+)'$/.test(s) || s === self ||
        (!script && (s === "'unsafe-inline'" || s === "data:" || s === "blob:")) ||
        // ignored by the browser beside a nonce or hash; the injected-script test below is what judges it
        (script && s === "'unsafe-inline'") ||
        ((name === "frame-src" || name === "child-src") && /^https:\/\/(www\.)?youtube-nocookie\.com(\/.*)?$/.test(s)) ||
        (name === "form-action" && /^https:\/\/github\.com(\/.*)?$/.test(s));
      expect(ok, `${at}: ${name} allows ${s}`).toBe(true);
    }
  }
}

// Opens `path` with `html` written into the server's own answer, headers untouched, as a hole in a page would let someone do.
async function openWith(page: Page, path: string, html: string) {
  await page.route((url) => url.pathname === path, async (route) => {
    if (!route.request().isNavigationRequest()) return route.fallback();
    const response = await route.fetch();
    const body = await response.text();
    const holed = body.replace(/<body[^>]*>/, (tag) => tag + html);
    expect(holed, "the page has a body to write into").not.toBe(body);
    await route.fulfill({ response, body: holed });
  });
  expect((await page.goto(path))?.status()).toBe(200);
}

test("every page in src/app is listed here, and each one's policy allows only the app and the player", async ({ request }) => {
  const files = readdirSync("src/app", { recursive: true }).map(String).filter((f) => /(^|\/)page\.tsx$/.test(f));
  expect(files.sort()).toEqual(pages.map((p) => p.file).sort());
  for (const { path } of pages) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(200);
    onlyOurs(res.headers()["content-security-policy"], path);
  }
});

test("the 404s and the page shown when the database is down have the policy too", async ({ request }) => {
  for (const [at, status] of [["/nobody-has-this", 404], ["/no-such-page/at-all", 404], [`http://localhost:3101/${ownerHandle}`, 500]] as const) {
    const res = await request.get(at);
    expect(res.status(), at).toBe(status);
    onlyOurs(res.headers()["content-security-policy"], at);
  }
});

for (const { path } of pages.filter((p) => p.closed))
  test(`${path} can't be framed, cached or indexed`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const headers = res.headers();
    expect(directives(headers["content-security-policy"]).get("frame-ancestors")).toEqual(["'none'"]);
    expect(headers["cache-control"]).toMatch(/\bno-store\b/);
    expect(headers["x-robots-tag"]).toMatch(/\bnoindex\b/);
  });

for (const { path } of pages)
  test(`an injected inline script doesn't run on ${path}`, async ({ page }) => {
    await page.addInitScript(() => { (window as any).ran = []; });
    await openWith(page, path, `<script>window.ran.push("script")</script><img src="/me.jpg" alt="" onload="window.ran.push('handler')">`);
    await page.waitForLoadState("load");
    await page.evaluate(() => { const s = document.createElement("script"); s.textContent = 'window.ran.push("added later")'; document.body.append(s); });
    expect(await page.evaluate(() => (window as any).ran)).toEqual([]);
  });

test("a nonce, where the policy has one, is new on every load", async ({ request }) => {
  for (const { path } of pages) {
    const policies = [await request.get(path), await request.get(path)].map((r) => r.headers()["content-security-policy"]);
    expect(policies[0], path).toBeTruthy();
    const [first, second] = policies.map((p) => p.match(/'nonce-[^']+'/)?.[0]);
    if (first) expect(second, path).not.toBe(first);
  }
});

test("the policy blocks nothing the pages themselves use", async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).blocked = [];
    document.addEventListener("securitypolicyviolation", (e) => (window as any).blocked.push(`${e.effectiveDirective} ${e.blockedURI} ${e.sample}`));
  });
  for (const { path } of pages) {
    const res = await page.goto(path);
    expect(res?.headers()["content-security-policy"], path).toBeTruthy();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => (window as any).blocked), path).toEqual([]);
  }
});

test("nothing loads from another site, on any page", async ({ page }) => {
  const asked: string[] = [];
  await page.route(/^https:\/\/elsewhere\.test\//, (r) => { asked.push(r.request().url()); return r.fulfill({ body: "", headers: { "access-control-allow-origin": "*" } }); });
  for (const { path } of pages) {
    await openWith(page, path, `<script src="https://elsewhere.test/script.js"></script>`);
    await page.evaluate(async () => {
      const loaded = (el: HTMLImageElement | HTMLIFrameElement, src: string) =>
        new Promise<void>((done) => { el.onload = el.onerror = () => done(); setTimeout(done, 2000); el.src = src; document.body.append(el); });
      await Promise.all([
        loaded(document.createElement("img"), "https://elsewhere.test/image.png"),
        loaded(document.createElement("iframe"), "https://elsewhere.test/frame"),
        fetch("https://elsewhere.test/fetch").catch(() => {}),
      ]);
    });
    expect(asked, path).toEqual([]);
  }
});

test("someone's page lets in youtube-nocookie.com's player, and not youtube.com's", async ({ page }) => {
  const asked: string[] = [];
  await page.route(/^https:\/\/www\.youtube(-nocookie)?\.com\//, (r) => { asked.push(new URL(r.request().url()).origin); return r.fulfill({ contentType: "text/html", body: "player" }); });
  await page.goto(`/${ownerHandle}`);
  await page.waitForLoadState("load");
  expect(asked, "nothing before a tap").toEqual([]);
  await page.evaluate(async (hosts) => {
    for (const host of hosts)
      await new Promise<void>((done) => {
        const frame = document.createElement("iframe");
        frame.onload = () => done();
        setTimeout(done, 2000);
        frame.src = `${host}/embed/abc`;
        document.body.append(frame);
      });
  }, [player, "https://www.youtube.com"]);
  expect(asked).toEqual([player]);
});
