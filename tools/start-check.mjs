// #22 criterion 3: `next start` with AUTH_SECRET removed exits non-zero within 10 s, naming it and printing no secret's value.
// OWNER_GITHUB_ID is malformed on purpose: the check must name it, and its value (a sentinel) must never be printed.
// Needs `npm run build` first. CI runs it right after the build with no env (criterion 4).
import { spawn } from "node:child_process";

const env = { ...process.env, DATABASE_URL: "postgres://start-check-user:start-check-pass@localhost:1/porch", AUTH_GITHUB_ID: "start-check-id",
  AUTH_GITHUB_SECRET: "start-check-github-secret", OWNER_GITHUB_ID: "start-check-owner-sentinel", PORCH_URL: "https://start-check.test", AUTH_TRUST_HOST: "1" };
delete env.AUTH_SECRET;
const server = spawn("npx", ["next", "start", "-p", "3290"], { env, detached: true });
let out = "";
server.stdout.on("data", (d) => (out += d));
server.stderr.on("data", (d) => (out += d));
const stop = () => { try { process.kill(-server.pid, "SIGKILL"); } catch {} };
const timer = setTimeout(() => { stop(); fail("still running after 10 s"); }, 10_000);

server.on("exit", (code) => {
  clearTimeout(timer);
  if (code === 0 || code === null) fail(`exited with ${code}`);
  if (!out.includes("Missing or invalid env: AUTH_SECRET, OWNER_GITHUB_ID")) fail("didn't name AUTH_SECRET and OWNER_GITHUB_ID");
  for (const v of ["start-check-owner-sentinel", "start-check-pass", "start-check-github-secret", "start-check-id", "start-check.test"]) if (out.includes(v)) fail(`printed a value (${v})`);
  console.log(`ok: next start without AUTH_SECRET exited ${code}: ${out.trim().split("\n").find((l) => l.includes("Missing"))}`);
});

function fail(why) {
  console.error(`FAIL start check: ${why}\n--- output ---\n${out}`);
  process.exit(1);
}
