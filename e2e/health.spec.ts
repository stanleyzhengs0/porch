// #22 criterion 5: /api/health on the normal server (up) and the closed-port one (down).
import { test, expect, type APIResponse } from "@playwright/test";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop-light", "no page: one project is enough"));

async function plain(r: APIResponse) {
  expect(r.headers()["cache-control"]).toBe("no-store");
  expect(r.headers()["set-cookie"]).toBeUndefined();
  expect(r.headers()["content-type"]).toContain("application/json");
  return r.text();
}

test("with Postgres up, health answers 200 up and the commit", async ({ request }) => {
  const r = await request.get("/api/health");
  expect(r.status()).toBe(200);
  expect(JSON.parse(await plain(r))).toEqual({ ok: true, db: "up", commit: "dev" });
});

test("with Postgres unreachable, health answers 503 down, with no env, host or error text", async ({ request }) => {
  const r = await request.get("http://localhost:3101/api/health");
  expect(r.status()).toBe(503);
  const text = await plain(r);
  expect(JSON.parse(text)).toEqual({ ok: false, db: "down", commit: "dev" });
  for (const leak of ["localhost", "porch", "ECONNREFUSED", "postgres", "Error", "secret"]) expect(text).not.toContain(leak);
});
