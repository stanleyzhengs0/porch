import { test, expect } from "@playwright/test";
import { porch } from "../src/config/porch";
import { firstProfileId, readHits } from "../src/db/index.ts";
import { close } from "../src/db/client.ts";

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

test("with Postgres unreachable, the hit endpoint says 503 and the page still works", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-light", "one closed-port server; check once");
  const down = "http://localhost:3101";
  const errors: string[] = [];
  // Chrome logs the beacon's 503 itself as "Failed to load resource"; that line is the 503 the criterion asks for, not a page error.
  page.on("console", (m) => m.type() === "error" && m.location().url !== `${down}/api/hit` && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  const beacon = page.waitForResponse((r) => r.url() === `${down}/api/hit`);
  await page.goto(`${down}/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(porch.name);
  expect((await beacon).status()).toBe(503);
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
  expect((await page.request.post(`${down}/api/hit`, { data: { kind: "view" } })).status()).toBe(503);
});
