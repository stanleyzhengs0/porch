// R2.10 QA (#69): a click counts only for a link the page shows, so not for one whose address the page leaves out (PAGE-4).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the clients read it when they open
// the route is app code: "@/x" is src/x.ts or src/x/index.ts (tsconfig.json)
registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    const at = new URL(`../${specifier.slice(2)}`, import.meta.url).href;
    return next([`${at}.ts`, `${at}/index.ts`].find((f) => existsSync(new URL(f))) ?? specifier, context);
  },
});
const { close, readHits } = await import("./index.ts");
const { makePage, insertLinks, end } = await import("./testing.ts");
const { POST } = await import("../app/api/hit/route.ts");

let maya: number, good: number, bad: number;
before(async () => {
  await recreate(url);
  migrate(url);
  maya = await makePage({ handle: "maya", name: "Maya", bio: "", time_zone: "UTC" });
  [good, bad] = await insertLinks(["https://example.com/", "javascript:alert(1)"].map((address, position) => ({ profile_id: maya, platform: "youtube", label: "Videos", handle: "", url: address, position, visible: true })));
});
after(async () => { await end(); await close(); await drop(url); });

const click = async (link: number) => (await POST(new Request("http://localhost:3000/api/hit", { method: "POST", headers: { "user-agent": "Mozilla/5.0 (iPhone) Safari" }, body: JSON.stringify({ kind: "click", page: "maya", link: String(link), ref: "" }) }))).status;

test("a click on a link the page leaves out is refused, and one on a link it shows counts", async () => {
  assert.equal(await click(bad), 400);
  assert.equal(await click(good), 204);
  assert.equal((await readHits(maya, 0)).length, 1);
});
