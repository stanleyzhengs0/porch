import { test, expect } from "@playwright/test";
import { close, firstProfileId, readHits } from "../src/db/index.ts";

const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
test.use({ userAgent: mac });
test.afterAll(close);

test("a view from the beacon is stored in Postgres under the first profile", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-light", "one server, one database; count once");
  const from = `https://pg-${Date.now()}.test/`;
  const since = Date.now() - 1000;
  const sent = page.waitForResponse((r) => r.url().endsWith("/api/hit") && r.status() === 204);
  await page.goto("/", { referer: from });
  await sent;
  const id = await firstProfileId();
  expect((await readHits(id, since)).filter((h) => h.ref === new URL(from).hostname)).toHaveLength(1);
});

// The page itself now needs Postgres (#18): its 500 screen is e2e/states.spec.ts's.
test("with Postgres unreachable, the hit endpoint says 503", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop-light", "one closed-port server; check once");
  expect((await request.post("http://localhost:3101/api/hit", { data: { kind: "view" } })).status()).toBe(503);
  // the body is checked before the database is asked: junk is refused, not counted as an outage
  expect((await request.post("http://localhost:3101/api/hit", { data: { kind: "nonsense" } })).status()).toBe(400);
  expect((await request.post("http://localhost:3101/api/hit", { data: { kind: "click", link: "youtube" } })).status()).toBe(400); // not a link id
  expect((await request.post("http://localhost:3101/api/hit", { data: { kind: "click" } })).status()).toBe(400);
});
