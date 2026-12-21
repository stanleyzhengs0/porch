// The Lighthouse gate: every page ≥ 95 in each category, mobile and desktop; SEO only on public pages. Needs `npm run build` first.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withDatabase } from "../src/db/fresh.ts";

const pages = [
  { path: "/", public: true },
  { path: "/admin/stats", public: false },
  // add each new page here: { path: "/edit", public: false }
];
const dir = mkdtempSync(join(tmpdir(), "porch-lh-"));
const port = 3109;
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (CLAUDE.md, Commands)");
const env = { ...process.env, DATABASE_URL: withDatabase(process.env.DATABASE_URL, "porch_lh"), PORCH_STATS_PASSWORD: "lh" };
execFileSync("node", ["src/db/fresh.ts"], { env, stdio: "inherit" }); // a fresh database, migrated and seeded
const server = spawn("npx", ["next", "start", "-p", String(port)], { env, stdio: "ignore", detached: true });
const stop = () => { try { process.kill(-server.pid); } catch {} };
process.on("exit", stop);

for (let i = 0; ; i++) {
  try { await fetch(`http://localhost:${port}/`); break; } catch { if (i > 60) throw new Error("server didn't start"); await new Promise((r) => setTimeout(r, 500)); }
}

const auth = `Basic ${Buffer.from("owner:lh").toString("base64")}`;
let failed = 0;
for (const page of pages) {
  for (const form of ["mobile", "desktop"]) {
    const out = join(dir, "r.json");
    execFileSync("npx", ["-y", "lighthouse@12", `http://localhost:${port}${page.path}`, ...(form === "desktop" ? ["--preset=desktop"] : []), "--quiet",
      `--extra-headers=${JSON.stringify({ Authorization: auth })}`, "--chrome-flags=--headless=new", "--output=json", `--output-path=${out}`], { stdio: "ignore" });
    const cats = Object.values(JSON.parse(readFileSync(out, "utf8")).categories).filter((c) => page.public || c.id !== "seo");
    const low = cats.filter((c) => c.score < 0.95);
    failed += low.length;
    console.log(`${low.length ? "FAIL" : "ok  "} ${page.path} ${form}: ${cats.map((c) => `${c.title} ${Math.round(c.score * 100)}`).join(" · ")}`);
  }
}
stop();
process.exit(failed ? 1 : 0);
