// R2.7 (#66), STAT-1: the hit endpoint itself, on a throwaway database. The beacon names its page in the body: `page`, the page's handle,
// beside the fields it sends today, as {"kind":"view","page":"maya","qr":false,"ref":"…"} and {"kind":"click","page":"maya","link":"12",…}.
// A body with no `page` stays the operator's (e2e/stats.spec.ts). The browser's side of it is e2e/public-page.spec.ts.
//
// That spec also needs two rows src/db/testing.ts can't write, and only src/db may open the database, so it runs this file with a word:
//   node src/db/public-page.test.ts retire <name>            a deleted account's name, as R2.21 will leave it
//   node src/db/public-page.test.ts photo <handle> <path>    the page's photo; an empty path is no photo
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";

const [word, name, path] = process.argv.slice(2);

if (word) {
  const sql = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });
  if (word === "retire") await sql`INSERT INTO retired_handles (hash) VALUES (${createHmac("sha256", process.env.HANDLE_HASH_KEY!).update(name).digest("hex")})`;
  else if (word === "photo") assert.equal((await sql`UPDATE profiles SET portrait = ${path} WHERE handle = ${name}`).count, 1);
  else throw new Error(`no such word: ${word}`);
  await sql.end();
} else {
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
  const { close } = await import("./index.ts");
  const { makePage, insertLinks, end } = await import("./testing.ts");
  const { POST } = await import("../app/api/hit/route.ts");
  const sql = postgres(url, { onnotice: () => {} });

  let operator: number, maya: number, theo: number, mayas: number, theos: number;
  before(async () => {
    await recreate(url);
    migrate(url);
    const page = (handle: string) => makePage({ handle, name: handle, bio: "", time_zone: "UTC" });
    operator = await page("operator"); // the first page: where every hit went in R1
    maya = await page("maya");
    theo = await page("theo");
    [mayas, theos] = await insertLinks([maya, theo].map((profile_id) => ({ profile_id, platform: "youtube", label: "Videos", handle: "@same", url: "https://example.com/", position: 0, visible: true })));
  });
  after(async () => { await sql.end(); await end(); await close(); await drop(url); });

  const send = (body: Record<string, unknown>) => POST(new Request("http://localhost/api/hit", {
    method: "POST", body: JSON.stringify(body),
    headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" },
  }));
  const stored = async (host: string) => (await sql`SELECT profile_id, kind, link_id, source FROM hits WHERE source LIKE ${host + "%"} ORDER BY id`).map((r) => ({ ...r }));

  test("STAT-1: a view, a scan and a tap are each stored for the page the beacon names", async () => {
    assert.equal((await send({ kind: "view", page: "maya", ref: "https://one.test/" })).status, 204);
    assert.equal((await send({ kind: "view", page: "theo", ref: "https://one.test/" })).status, 204);
    assert.equal((await send({ kind: "click", page: "theo", link: String(theos), ref: "https://one.test/" })).status, 204);
    assert.deepEqual(await stored("one.test"), [
      { profile_id: maya, kind: "view", link_id: null, source: "one.test" },
      { profile_id: theo, kind: "view", link_id: null, source: "one.test" },
      { profile_id: theo, kind: "click", link_id: theos, source: "one.test" },
    ]);
    assert.equal((await send({ kind: "view", page: "theo", qr: true, ref: "" })).status, 204);
    assert.deepEqual(await stored("QR code"), [{ profile_id: theo, kind: "view", link_id: null, source: "QR code" }]);
    assert.equal((await sql`SELECT 1 FROM hits WHERE profile_id = ${operator}`).length, 0, "the operator's page got someone else's hit");
  });

  test("STAT-1: a tap naming another page's link, or any hit naming no page there is, stores nothing", async () => {
    await send({ kind: "click", page: "maya", link: String(theos), ref: "https://two.test/" });
    await send({ kind: "click", page: "theo", link: String(mayas), ref: "https://two.test/" });
    await send({ kind: "view", page: "nobody-here", ref: "https://two.test/" });
    await send({ kind: "click", page: "nobody-here", link: String(mayas), ref: "https://two.test/" });
    assert.deepEqual(await stored("two.test"), []);
    await send({ kind: "click", page: "maya", link: String(mayas), ref: "https://two.test/" }); // its own link does count
    assert.deepEqual(await stored("two.test"), [{ profile_id: maya, kind: "click", link_id: mayas, source: "two.test" }]);
  });
}
