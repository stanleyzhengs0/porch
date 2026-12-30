// SYS-5: a 404 page has the content policy wherever it is, beside the endpoints and Next's own files too.
import { test, expect } from "@playwright/test";

test("a 404 beside an endpoint or Next's files has the content policy", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop-light", "headers don't change with the size: one project is enough");
  for (const path of ["/api/hit/nope", "/api/health/nope", "/api/email/nope", "/api/nope", "/_next/nope"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    expect(res.headers()["content-security-policy"], path).toContain("script-src 'self' 'nonce-");
  }
});
