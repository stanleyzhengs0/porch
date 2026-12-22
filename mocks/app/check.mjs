// Proves the mock: every screen and state opens by its address, the words are the requirements' words, nothing runs off
// the side, nothing asks the network, the 20 journeys click through, the motion is there and Reduce Motion takes it away,
// and axe finds nothing serious. One browser, no workers. Run: node mocks/app/check.mjs [part ...] (states words axe journeys motion)
// MOCK=<url> checks a copy (a deliberately broken one, or one that is hosted); ONLY=S8 keeps states and axe to addresses that start so
import { readFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { build } from "./build.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), url = process.env.MOCK ?? new URL("index.html", import.meta.url).href;
const req = read("../../docs/app/requirements.md"), parts = process.argv.slice(2), want = (p) => !parts.length || parts.includes(p), bad = [];
const no = (where, what) => { bad.push(`${where}: ${what}`); console.error(`  x ${where}: ${what}`); };
if (!process.env.MOCK && read("index.html") !== build()) no("index.html", "is not what the sources build; run node mocks/app/build.mjs");

const browser = await chromium.launch({ channel: "chrome" });
let at = "";
async function open(opts = {}, hidden = true) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: "light", permissions: ["clipboard-read", "clipboard-write"], ...opts });
  if (hidden) await ctx.addInitScript(() => { try { localStorage.porchMock = "hidden"; } catch {} });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => no(at, e.message)); p.on("console", (m) => ["error", "warning"].includes(m.type()) && no(at, m.text()));
  p.on("request", (r) => /^(https?|wss?):/.test(r.url()) && no(at, `asked the network for ${r.url()}`));
  return p;
}
const visit = async (p, hash) => { at = hash; await p.goto("about:blank"); await p.goto(`${url}#${hash}`); };

// Whatever sticks out past the sides, unless something it's in cuts or scrolls it
const sticksOut = () => {
  const cut = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflowX !== "visible") return true; return false; };
  return [...document.querySelectorAll("#app *, #sheet.on *, #said.on, #buzz *")].filter((e) => {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest(".vh, .scribble")) return false; // the scribble's arrow hangs off it on purpose
    const c = getComputedStyle(e), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    return ((r.right > innerWidth + 1 || r.left < -1) && !cut(e)) || (own && c.display !== "inline" && c.overflowX === "visible" && e.scrollWidth > e.clientWidth + 1);
  }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${e.className?.baseVal ?? e.className} "${e.textContent.trim().slice(0, 30)}"`);
};
// Everything a finger presses is 44px, bar a link inside a sentence, a row's own cover, and the chart's bars (the arrow keys and one readout serve all of them)
const small = () => [...document.querySelectorAll("#app a, #app button, #app input, #app select, #sheet.on button, #sheet.on a, #sheet.on input")].filter((e) => {
  if (e.closest("[inert], .row > .open, .daily, .looks, .checks, .check") || e.classList.contains("open")) return false;
  const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === "hidden") return false;
  if (e.tagName === "A" && c.display === "inline") return false;
  const more = parseFloat(getComputedStyle(e, "::after").height) || 0;
  return Math.max(r.height, more) < 43.5;
}).slice(0, 3).map((e) => `${e.textContent.trim().slice(0, 24) || e.getAttribute("aria-label")} ${Math.round(e.getBoundingClientRect().height)}px`);
const words = () => [document.title, ...[...document.querySelectorAll("#app, #sheet.on, #said, #buzz")].flatMap((r) => [r.innerText, r.textContent, ...[...r.querySelectorAll("*")].flatMap((e) => [e.getAttribute("aria-label"), e.getAttribute("placeholder"), e.value, e.tagName === "LABEL" ? e.textContent : ""])])].filter(Boolean).join("\n");
const plain = (s) => s.replace(/[‘’]/g, "'").replace(/["“”]/g, "'").replace(/\s+/g, " ").trim();

const p = await open();
await visit(p, "S1");
const manifest = await p.evaluate(() => LIST.flatMap((s) => statesOf(s).map(([k]) => `${s[0]}/${k}`)));
const has = new Set(manifest.map((m) => m.split("/")[0]));
const screens = [...new Set([...req.matchAll(/\bS(\d+)\./g)].map((m) => `S${m[1]}`))].filter((s) => new RegExp(`^#### .*\\b${s}\\.`, "m").test(req)), emails = [...req.matchAll(/^\| (E\d+) \|/gm)].map((m) => m[1]);
for (const s of [...screens, ...emails]) if (!has.has(s)) no(s, "is in the requirements and not in the mock");
if (screens.length !== 36 || emails.length !== 19) no("requirements", `${screens.length} screens and ${emails.length} emails, not 36 and 19`);

if (process.env.ONLY) manifest.splice(0, Infinity, ...manifest.filter((m) => m.startsWith(process.env.ONLY)));
let shown = "";
if (want("states") || want("words")) {
  for (const m of manifest) {
    await visit(p, m);
    if (await p.evaluate(() => route.unknown || !document.querySelector("#app").textContent.trim())) no(m, "didn't open");
    shown += `\n${await p.evaluate(words)}`;
    for (const w of [390, 320, 820, 1440]) {
      await p.setViewportSize({ width: w, height: w < 700 ? 844 : 900 });
      for (const x of await p.evaluate(sticksOut)) no(`${m} at ${w}`, `runs over: ${x}`);
      if (w === 390) for (const x of await p.evaluate(small)) no(m, `too small to press: ${x}`);
      if (w === 1440) shown += `\n${await p.evaluate(words)}`;
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }
  console.log(`states: ${manifest.length} opened at 320, 390, 820 and 1440 (${screens.length} screens, ${emails.length} emails)`);
}

// Every quoted word in §1 and §2, with {…} standing for anything
if (want("words")) {
  const spec = req.split("## 1. The frame")[1].split("## 3.")[0], seen = plain(shown), quotes = new Set([...spec.matchAll(/\*\*"([^*]+?)"\*\*/g)].flatMap((m) => m[1].split(/" *[·.]? *"/)).map(plain));
  // the emails: subject and text, up to the first alternative
  for (const row of spec.split("\n").filter((l) => /^\| E\d+ \|/.test(l))) for (const m of row.matchAll(/"([^"]{12,})"/g)) quotes.add(plain(m[1]));
  const any = (s) => new RegExp(s.replace(/\{[^{}]*\}/g, "{}").split(/ ?(?:\{[^{}]*\{\}[^{}]*\}|\{\}) ?/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".{0,160}?"), "i");
  const ELSEWHERE = JSON.parse(read("elsewhere.json"));
  for (const q of quotes) if (!any(q).test(seen) && !ELSEWHERE[q]) no("words", `nowhere in the mock: "${q}"`);
  for (const q of Object.keys(ELSEWHERE)) if (!quotes.has(q)) no("elsewhere.json", `no longer in the requirements: "${q}"`);
  console.log(`words: ${quotes.size} quoted in the requirements, ${Object.keys(ELSEWHERE).length} shown elsewhere`);
}

if (want("axe")) {
  let n = 0;
  for (const m of manifest) {
    await visit(p, m); await p.evaluate(() => { const s = new CSSStyleSheet(); s.replaceSync("*, *::before, *::after { transition: none !important }"); document.adoptedStyleSheets = [s]; }); // colours are read at rest
    for (const [scheme, w] of [["light", 390], ["dark", 390], ...(/\/(default|paid|edit)$/.test(m) ? [["light", 1440], ["dark", 1440]] : [])]) {
      await p.emulateMedia({ colorScheme: scheme }); await p.setViewportSize({ width: w, height: 900 });
      await p.waitForFunction((s) => document.documentElement.dataset.mode === s, scheme, { timeout: 2000 }).catch(() => no(m, `isn't ${scheme}`)); // the page hears of the change a frame later
      const { violations } = await new AxeBuilder({ page: p }).exclude("#review").analyze(); n++;
      for (const v of violations) if (["serious", "critical"].includes(v.impact)) no(`${m} ${scheme} ${w}`, `${v.id}: ${v.nodes[0].html.slice(0, 110)} ${v.nodes[0].any[0]?.message ?? ""}`);
    }
  }
  console.log(`axe: ${n} runs, light and dark`);
}

/* The journeys, by hand, as the coach asks: real presses, with the motion on */
async function walk(size, touch) {
  const q = await open({ viewport: size, hasTouch: touch, reducedMotion: "no-preference", acceptDownloads: true }, false), phone = size.width < 768;
  const press = (name, i = 0) => q.locator("#app, #sheet.on, #said").getByRole("button", { name }).or(q.locator("#app, #sheet.on").getByRole("link", { name })).filter({ visible: true }).nth(i).click();
  const type = (label, text) => q.locator("#app, #sheet.on").getByLabel(label, { exact: true }).filter({ visible: true }).first().fill(text);
  const mail = (id) => q.locator(`.buzz a[href^="#${id}"]`).click(), inMail = (i = 0) => q.locator(".mail .txtbody a").nth(i).click(), next = () => q.locator(".coach [data-rv=step]").click();
  const mock = (f, a) => q.evaluate(f, a);
  const same = (what, got, exp) => { if (JSON.stringify(got) !== JSON.stringify(exp)) no(`${at} ${size.width}`, `${what}: ${JSON.stringify(got)}, not ${JSON.stringify(exp)}`); };
  const J = {
    J0: async () => { await press(/porch\.link\/stanleyzheng/); await press(/YouTube/); },
    J1: async () => { await press(/porch\.link\/noor/); await press(/Shop the December kiln/); await q.goBack(); await mock(() => go("S13")); same("the tap is counted", await mock(() => db.live.clicks.shop), 1); await q.goBack(); await q.goForward(); },
    J2: async () => {
      await type("Your name on Porch", "maya"); await q.getByText("maya is free").waitFor(); await press("Claim it"); await type("Your email", "maya@example.com"); await press("Email me a link"); await mail("E1"); await inMail(); await press("Sign in");
      await type("What should we call you?", "Maya Ruiz"); await press("Make my page"); await press("Add a link", 0); await type("Address", "youtube.com/@mayamakes"); same("the name fills in", await q.locator("#f-lname:visible").inputValue(), "YouTube"); await press("Done"); await q.locator(".row b", { hasText: "YouTube" }).waitFor();
      await press(/Edit your photo/); await type("Bio", "Clay and code"); await press("Done"); if (phone) { await press("Preview"); await q.locator(".full").getByText("Clay and code").waitFor(); await press("Close"); } else await q.locator(".phone").getByText("Clay and code").waitFor();
      await press("Share"); await press("Copy"); await q.waitForFunction(() => rv.n >= 10); await press("Page"); await press("Open"); await q.locator("h1", { hasText: "Maya Ruiz" }).waitFor(); await q.locator(".links").getByText("YouTube").waitFor();
    },
    J3: async () => { await press("Continue with GitHub"); await press("Allow, but my email is hidden"); await type("Your email", "maya@example.com"); await type("Your name on Porch", "maya"); await press("Make my page"); await mail("E2"); await inMail(); },
    J4: async () => { await type("Your email", "noor@example.com"); await press("Email me a link"); await q.getByText("Check your email").first().waitFor(); await next(); await press("Email me a new link"); await mail("E1"); await inMail(); await press("Sign in"); },
    J5: async () => { await press("Show full screen"); await next(); await next(); await q.getByText("QR code").first().waitFor(); },
    J6: async () => { await press(/Name on Porch/); await type("Your name on Porch", "noorvale"); await press("Change it"); await q.getByText("Your page is now porch.link/noorvale.").waitFor(); await next(); same("the address", await mock(() => location.hash), "#S2?h=noorvale"); },
    J7: async () => { await press(/See which app sent people/); await press("Pay $29"); await press("Pay $29.00"); await press("Connect your domain?"); await type("Your domain", "noorvalepots.example"); await press("Connect"); await press("Check now"); await q.waitForFunction(() => !ui.busy && db.me.domain.found.length === 1); await press("Check now"); await mail("E15"); await inMail(); },
    J8: async () => { await type("What’s it for?", "Raku firing at night"); await press("Make link"); await q.locator(".post b", { hasText: "Raku" }).waitFor(); await next(); await press(/YouTube/); await next(); await q.locator(".bars b", { hasText: "Raku" }).waitFor(); },
    J9: async () => { await next(); await next(); await mail("E8"); await inMail(); await press("Cancel plan"); await q.getByText("You won’t be charged again.").first().waitFor(); await next(); await mail("E12"); await next(); same("links still up", await q.locator(".links li").count(), 6); },
    J10: async () => { await next(); await mail("E9"); await inMail(1); await press("Confirm withdrawal"); await mail("E13"); },
    J11: async () => { await next(); await mail("E11"); await inMail(); await press("Update card"); await press("Save this card"); await q.getByText("You’re on the $29 plan").first().waitFor(); },
    J12: async () => { await press(/Bring your links/); await type("Your Linktree address", "linktr.ee/noorvale"); await press("Next"); await press(/Open linktr\.ee/); await press("Copy the whole page"); await press("Back"); const box = q.locator("#f-paste"); await box.focus(); await q.keyboard.press("ControlOrMeta+v"); await press("Next"); await q.getByText(/^We found/).waitFor(); await q.getByLabel(/These are my links/).check(); await press(/^Add \d links/); await q.locator(".row b", { hasText: "Patreon" }).waitFor(); await press("Look"); await q.getByRole("radio", { name: "Sage" }).check({ force: true }); same("the theme", await mock(() => db.me.theme), "sage"); },
    J13: async () => { await next(); await mail("E14"); await inMail(); await press(/Saturday wheel class/, 1); await press("It’s fine"); },
    J14: async () => { await type("Address", "verify-login.example"); await press("Done"); await next(); await mail("E4"); await inMail(); await press("Change it"); await type("Address", "noorvalepots.example/new-shop"); await press("Done"); await q.locator(".row .ad", { hasText: "new-shop" }).waitFor(); },
    J15: async () => {
      await q.getByLabel("It pretends to be someone else").check(); await type("Tell us more", "These are my pots."); await press("Send report"); await next(); await press(/^noor/); await press("Warn"); await press("Warn", 1); await mail("E5"); await inMail(); await next(); await press("Pause page"); await press("Pause page", 1); await next(); await q.getByText("This page is paused").waitFor();
      await next(); await type("Tell us why", "Both studios are mine."); await press("Send appeal"); await next(); await press(/^noor/); await press("Answer appeal"); await press("Answer appeal", 1); await mail("E7");
    },
    J16: async () => { await q.getByRole("switch").click(); await next(); await type("Your email", "june@example.org"); await press("Sign up"); await mail("E16"); await inMail(); await press("Yes, sign me up"); await next(); const d = q.waitForEvent("download"); await press("Download CSV"); if (!readFileSync(await (await d).path(), "utf8").includes("june@example.org")) no(at, "the CSV has no june"); await next(); await press("Leave the list"); },
    J17: async () => {
      const d = q.waitForEvent("download"); await press(/Download everything/); const zip = await (await d).path(), dir = mkdtempSync(`${tmpdir()}/porch-mock-`);
      execFileSync("unzip", ["-q", zip, "-d", dir]); if (!readFileSync(`${dir}/index.html`, "utf8").includes("Shop the December kiln")) no(at, "the download has no page in it");
      await press(/Delete my page/); await type("Type noor to delete it", "noor"); await press("Delete my page"); await mail("E17"); await next(); await q.getByText("No page here").waitFor(); same("claiming it", await q.getByRole("button", { name: /Claim/ }).count(), 0);
    },
    J18: async () => { await press(/^Email noor/); await type("New email", "studio@example.com"); await press("Send a link to it"); await mail("E2"); await inMail(); await q.getByText(/Your email is now studio@example.com/).waitFor(); await mail("E3"); },
    J19: async () => { await press("Add a video"); await type("YouTube address", "youtube.com/watch?v=abc"); await press("Done"); await q.locator(".video-row").waitFor(); await press("Open"); await press(/Plays from YouTube/); },
    J20: async () => { await type("Your email", "maya@example.com"); await press("terms"); await next(); await q.goBack(); await q.goBack(); same("the email", await q.locator("#f-email").inputValue(), "maya@example.com"); },
  };
  const ids = await (await visit(q, "S1"), mock(() => JOURNEYS.map(([id]) => id)));
  if (ids.join() !== Object.keys(J).join()) no("journeys", "the list and the check differ");
  for (const id of ids) {
    await visit(q, "S1"); at = id; if (!(await q.locator(".drawer").count())) await q.locator("#review .tab").click();
    await q.locator(`[data-rv="journey:${id}"]`).click();
    try { q.setDefaultTimeout(6000); await J[id](); await q.locator(".coach", { hasText: "Done." }).waitFor(); }
    catch (e) { no(`${id} at ${size.width}`, `${e.message.split("\n").slice(0, 4).join(" ")} | coach: ${await q.locator(".coach").textContent().catch(() => "")}`); }
  }
  console.log(`journeys: ${ids.length} clicked through at ${size.width}`);
  await q.context().close();
}
if (want("journeys")) { await walk({ width: 390, height: 844 }, true); await walk({ width: 1440, height: 900 }); }

/* M1 to M13: what each moves, and that Reduce Motion stops it moving */
if (want("motion")) {
  const MOVES = ["translate", "scale", "rotate", "stroke-dashoffset"];
  for (const still of [false, true]) {
    const q = await open({ reducedMotion: still ? "reduce" : "no-preference" }); q.setDefaultTimeout(5000);
    const wide = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: still ? "reduce" : "no-preference" });
    // every property that starts to change from here on
    const listen = (x) => x.evaluate(() => { window.ran = new Set(); window.ear ??= document.addEventListener("transitionrun", (e) => window.ran.add(e.propertyName), true) ?? 1; });
    const ran = async (x, ms = 120) => { await x.waitForTimeout(ms); return x.evaluate(() => [...window.ran]); };
    const says = (id, props, need) => { at = id; const moved = props.filter((k) => MOVES.includes(k)); if (still && moved.length) no(id, `still moves with Reduce Motion: ${moved}`); if (!still) for (const n of need) if (!props.includes(n)) no(id, `doesn't change ${n} (${props})`); };
    const order = (x) => x.evaluate(() => db.me.links.map((l) => l.id).join());
    await q.addInitScript(() => { window.ran = new Set(); window.ear = 1; addEventListener("transitionrun", (e) => window.ran.add(e.propertyName), true); });
    await visit(q, "S2/default"); const first = await ran(q, 900); says("M1", first, ["translate", "opacity"]); says("M2", first, ["stroke-dashoffset"]);
    if (still && (await q.evaluate(() => [...document.querySelectorAll(".m1, .scribble")].some((e) => +getComputedStyle(e).opacity < 1)))) no("M1", "something isn't there with Reduce Motion");
    await visit(wide, "S2/default"); await wide.waitForTimeout(still ? 50 : 1300); await listen(wide); await wide.locator(".links a").first().hover(); says("M4", await ran(wide), ["background-color", "translate"]);
    await wide.mouse.down(); says("M3", await ran(wide), ["scale"]); await wide.mouse.move(5, 500); await wide.mouse.up();
    // M5, M6: down two rows by the handle, then back up by the keys
    await visit(q, "S8/default"); const g = await q.locator(".grab").nth(0).boundingBox(), y = g.y + g.height / 2, x0 = g.x + g.width / 2, was = await order(q);
    await listen(q); await q.mouse.move(x0, y); await q.mouse.down(); await q.mouse.move(x0, y + 90, { steps: 6 }); await q.mouse.move(x0, y + 175, { steps: 6 }); says("M5", await ran(q), ["translate"]);
    if (!still) { const near = await q.locator(".row.up").boundingBox(); if (Math.abs(near.y + near.height / 2 - (y + 175)) > 12) no("M5", "the row isn't under the finger"); }
    await listen(q); await q.mouse.up(); says("M6", await ran(q), ["translate"]); if ((await order(q)) !== "yt,ig,shop,tt,class,mail") no("M6", `dropped in the wrong place: ${await order(q)} from ${was}`);
    await q.locator('[data-grab="shop"]').focus(); await q.keyboard.press("ArrowUp"); await q.keyboard.press("ArrowUp"); if ((await order(q)) !== was) no("M6", `the keys moved it to ${await order(q)}`);
    if (!/1 of 6/.test(await q.locator("#tell").textContent())) no("M6", "VoiceOver isn't told the new place");
    await q.locator('[data-grab="shop"]').click(); await listen(q); await q.getByRole("button", { name: "Move down" }).click(); says("M6 by button", await ran(q), ["translate"]); if (!(await order(q)).startsWith("yt,shop")) no("M6", "Move down didn't");
    // M9, M7: the sheet, dragged and pressed; then a new row
    await listen(q); await q.getByRole("button", { name: "Add a link" }).click(); says("M9", await ran(q), ["translate"].concat(still ? [] : ["opacity"]));
    await q.waitForTimeout(300); const grip = await q.locator("#sheet .grip").boundingBox(), gy = grip.y + grip.height / 2; const pull = async (d) => { await q.mouse.move(195, gy); await q.mouse.down(); await q.mouse.move(195, gy + d, { steps: 5 }); await q.mouse.up(); await q.waitForTimeout(350); };
    await pull(80); if (!(await q.locator("#sheet.on").count())) no("M9", "a short pull closed the sheet"); await pull(420); if (await q.locator("#sheet.on").count()) no("M9", "a long pull didn't close the sheet");
    await q.getByRole("button", { name: "Add a link" }).click(); await q.locator("#f-url:visible").fill("patreon.com/noorvale"); await listen(q); await q.getByRole("button", { name: "Done" }).click(); await q.locator(".row b", { hasText: "Patreon" }).waitFor(); says("M7", await ran(q, 300), ["translate", "opacity"]);
    if (!(await q.locator(".row b", { hasText: "Patreon" }).evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }))) no("M7", "the new row is out of sight");
    // M8, M10, M11
    await q.getByRole("button", { name: /^Instagram/ }).click(); await q.waitForTimeout(300); await listen(q); await q.getByRole("button", { name: "Delete link" }).click(); says("M8, M11", await ran(q, 700), ["opacity", "translate"]); if ((await order(q)).includes("ig")) no("M8", "still there");
    await q.getByRole("button", { name: "Undo" }).click(); if (!(await order(q)).includes("ig")) no("M8", "Undo didn't bring it back");
    await q.waitForTimeout(400); await listen(q); await q.getByRole("switch", { name: "Show YouTube" }).click(); says("M10", await ran(q), ["translate"]);
    await visit(q, "S31/default"); await listen(q); await q.getByRole("radio", { name: "Sky" }).check({ force: true }); const c = await ran(q); says("M12", c, ["background-color"]); if (still && c.includes("background-color") && (await q.evaluate(() => getComputedStyle(document.querySelector(".phone .ground")).transitionDuration)) !== "0s") no("M12", "colours still fade with Reduce Motion");
    await visit(q, "S2/video"); await q.waitForTimeout(still ? 50 : 1300); await listen(q); await q.getByRole("button", { name: /Plays from YouTube/ }).click(); says("M13", await ran(q), ["opacity"]);
    await q.context().close(); await wide.context().close();
  }
  console.log("motion: M1 to M13, moving and with Reduce Motion");
}

await browser.close();
if (bad.length) { console.error(`${bad.length} wrong`); process.exit(1); }
console.log("ok");
