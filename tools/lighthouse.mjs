// The Lighthouse gate: every page ≥ 95 in each category, mobile and desktop; SEO only on public pages. Needs `npm run build` first.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withDatabase } from "../src/db/fresh.ts";
import { porch } from "../src/config/porch.ts";

const pages = [
  { path: "/", public: true },
  { path: `/${porch.handle}`, public: true }, // the owner's page, where his bios point (#52)
  { path: "/login", public: false },
  { path: "/signup", public: false },
  { path: "/login/sent?email=you%40example.com", public: false },
  { path: "/login/confirm", public: false },
  { path: "/welcome", public: false }, // signed in, with no page yet
  { path: "/admin/stats", public: false }, // signed in: the seeded session's cookie
  { path: "/qr", public: false }, // noindex on purpose: the code is for showing in person (#13)
  // add each new page here: { path: "/edit", public: false }
];
const dir = mkdtempSync(join(tmpdir(), "porch-lh-"));
const port = 3109;
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (CLAUDE.md, Commands)");
const env = { ...process.env, DATABASE_URL: withDatabase(process.env.DATABASE_URL, "porch_lh"), AUTH_SECRET: "lh-only-secret-lh-only-secret-lh-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "lh", AUTH_GITHUB_SECRET: "lh", OWNER_GITHUB_ID: "4242", PORCH_OPEN: "1" }; // open, so /signup and /login are audited with their forms
execFileSync("node", ["src/db/fresh.ts"], { env, stdio: "inherit" }); // a fresh database, migrated and seeded
process.env.DATABASE_URL = env.DATABASE_URL; // the session goes in porch_lh
const { ownerSession } = await import("../e2e/owner.ts");
const { close } = await import("../src/db/index.ts");
const session = await ownerSession(), newcomer = await ownerSession(undefined, "7");
await close();
const server = spawn("npx", ["next", "start", "-p", String(port)], { env, stdio: "ignore", detached: true });
const stop = () => { try { process.kill(-server.pid); } catch {} };
process.on("exit", stop);

for (let i = 0; ; i++) {
  try { await fetch(`http://localhost:${port}/`); break; } catch { if (i > 60) throw new Error("server didn't start"); await new Promise((r) => setTimeout(r, 500)); }
}

const audit = (path, form) => {
  const out = join(dir, "r.json");
  execFileSync("npx", ["-y", "lighthouse@12", `http://localhost:${port}${path}`, ...(form === "desktop" ? ["--preset=desktop"] : []), "--quiet",
    ...(/^\/(login|signup)/.test(path) ? [] : [`--extra-headers=${JSON.stringify({ Cookie: `authjs.session-token=${path === "/welcome" ? newcomer : session}` })}`]), // signed in, those send you on
    "--chrome-flags=--headless=new", "--output=json", `--output-path=${out}`], { stdio: "ignore" });
  return JSON.parse(readFileSync(out, "utf8"));
};
// One unscored warm-up audit first (#47): on a cold CI runner the run's first audit alone showed TBT 260-400 ms (/ mobile 90-92)
// in 4 of 55 attempts, while no later mobile audit passed 130 ms. A real slowdown still shows in every scored audit below.
const warm = audit(pages[0].path, "mobile");
console.log(`     warm-up ${pages[0].path} mobile (not scored): total-blocking-time ${warm.audits["total-blocking-time"]?.displayValue}`);

let failed = 0;
for (const page of pages) {
  for (const form of ["mobile", "desktop"]) {
    const report = audit(page.path, form);
    // a redirect would audit another page under this one's name (a stale session cookie: /login instead of /admin/stats)
    const { pathname, search } = new URL(report.finalDisplayedUrl), landed = pathname + search;
    if (landed !== page.path) { failed++; console.log(`FAIL ${page.path} ${form}: ended up at ${landed}`); continue; }
    const cats = Object.values(report.categories).filter((c) => page.public || c.id !== "seo");
    const low = cats.filter((c) => c.score < 0.95);
    failed += low.length;
    console.log(`${low.length ? "FAIL" : "ok  "} ${page.path} ${form}: ${cats.map((c) => `${c.title} ${Math.round(c.score * 100)}`).join(" · ")}`);
    // the metrics behind Performance, for every run, so a CI-only drop can be read against the runs that passed
    console.log(`     ${["first-contentful-paint", "largest-contentful-paint", "total-blocking-time", "cumulative-layout-shift", "speed-index", "server-response-time"].map((id) => `${id} ${report.audits[id]?.displayValue}`).join(" · ")}`);
  }
}
stop();
process.exit(failed ? 1 : 0);
