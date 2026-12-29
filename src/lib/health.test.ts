// #22 criteria 5 and 6: /api/health's answer from a database ping, and that the route stays public and off the Lighthouse list.
// The real servers' answers (up on the normal one, down on the closed port) are e2e/health.spec.ts's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { health } from "./health.ts";
import { isReserved } from "./reserved.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("up: 200 with the commit", async () => {
  assert.deepEqual(await health(async () => {}, "abc123"), { status: 200, body: { ok: true, db: "up", commit: "abc123" } });
});

test("a failed ping is 503 down, and the error's text stays out of the body", async () => {
  const r = await health(async () => { throw new Error("connect ECONNREFUSED 10.0.0.7:5432 password=hunter2"); }, "abc123");
  assert.deepEqual(r, { status: 503, body: { ok: false, db: "down", commit: "abc123" } });
});

test("a ping slower than the limit is 503 down, answered at the limit", async () => {
  const t = Date.now();
  const r = await health(() => new Promise(() => {}), "dev", 200);
  assert.equal(r.status, 503);
  assert.ok(Date.now() - t < 1000, "waited past the limit");
  assert.equal((await health(() => new Promise((ok) => setTimeout(ok, 50)), "dev", 200)).status, 200);
});

test("the limit is 2 s", async () => {
  assert.match(read("./health.ts"), /ms = 2000/);
});

test("/api/health is public: the proxy only gates /admin, api is reserved, and it isn't on the Lighthouse list", () => {
  assert.ok(existsSync(new URL("../app/api/health/route.ts", import.meta.url)));
  const matcher = /matcher: \[([^\]]*)\]/.exec(read("../proxy.ts"))![1].match(/"[^"]*"/g)!;
  const runs = (path: string) => matcher.some((m) => new RegExp(`^${m.slice(1, -1)}$`).test(path)); // every page, for its content policy (SYS-5)
  assert.deepEqual(["/api/health", "/", "/admin/stats"].map(runs), [false, true, true]);
  assert.ok(isReserved("api"));
  assert.ok(!read("../../tools/lighthouse.mjs").includes("/api/"));
});
