// R1 #19: two profiles, and neither can read, count or change the other's rows through any src/db/ function.
// Every case runs both ways (A against B, then B against A), so a read that drops its profile filter fails whichever profile comes first.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";
import { summarize } from "../lib/stats.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
const api = await import("./index.ts");
const { addHit, readHits, readLinks, readProfile, updateLink } = api;
const sql = postgres(url, { onnotice: () => {} });

// Exports that take no profile, so there's nothing to isolate. A new export goes in `cases`, or here with its reason.
const exempt: Record<string, string> = {
  firstProfileId: "R1's one owner: finds the page's profile, it doesn't read a profile's rows (R2 looks profiles up by handle)",
  close: "ends the connection; reads and writes nothing",
};

type Side = { id: number; name: string; links: number[] };
let a: Side, b: Side;
const now = Date.now();

async function makeProfile(handle: string, name: string, labels: string[]): Promise<Side> {
  const [{ id }] = await sql`INSERT INTO profiles (handle, name, bio, portrait, portrait_alt, signature, time_zone)
    VALUES (${handle}, ${name}, ${name + "'s bio"}, ${"/" + handle + ".jpg"}, ${name}, ${name}, 'UTC') RETURNING id`;
  const links = await sql`INSERT INTO links ${sql(labels.map((label, position) => ({ profile_id: id, platform: "youtube", label, handle: "@" + handle, line: label, url: `https://${handle}.test/${position}`, position })))} RETURNING id`;
  const ids = links.map((l) => l.id as number);
  for (const [i, ts] of [now - 3_600_000, now - 60_000].entries()) {
    await addHit(id, { ts, kind: "view", link: null, ref: `${handle}.test`, device: i ? "phone" : "desktop" });
    await addHit(id, { ts, kind: "click", link: String(ids[i]), ref: `${handle}.test`, device: "phone" });
  }
  return { id, name, links: ids };
}

// Everything B has, read back through B, and its rows as the database holds them, to the byte.
const snapshot = async (p: Side) => JSON.stringify({
  profile: await readProfile(p.id), links: await readLinks(p.id, true), hits: await readHits(p.id, 0),
  rows: await sql`SELECT (SELECT row_to_json(p)::text FROM profiles p WHERE id = ${p.id}) AS profile,
    (SELECT json_agg(l ORDER BY id)::text FROM links l WHERE profile_id = ${p.id}) AS links,
    (SELECT json_agg(h ORDER BY id)::text FROM hits h WHERE profile_id = ${p.id}) AS hits`,
});
async function leavesAlone(them: Side, write: () => Promise<unknown>) {
  const was = await snapshot(them);
  await write();
  assert.equal(await snapshot(them), was, `${them.name}'s rows changed`);
}

// One per profile-taking export: called with `me`, it sees none of `them`'s rows and changes none of them.
const cases: Record<string, (me: Side, them: Side) => Promise<void>> = {
  async readProfile(me) {
    assert.equal((await readProfile(me.id))?.name, me.name);
  },
  async readLinks(me) {
    for (const hidden of [false, true]) assert.deepEqual((await readLinks(me.id, hidden)).map((l) => l.id), me.links);
  },
  async readHits(me) {
    const hits = await readHits(me.id, 0);
    assert.equal(hits.length, 4);
    for (const h of hits) assert.ok(h.ref === `${me.name.toLowerCase()}.test` && (h.link === null || me.links.includes(Number(h.link))), `${me.name} read ${JSON.stringify(h)}`);
  },
  async updateLink(me, them) {
    const [mine] = me.links;
    await leavesAlone(them, () => updateLink(me.id, mine, { label: "Renamed", position: 9, visible: false }));
    const last = (await readLinks(me.id, true)).at(-1)!;
    assert.deepEqual([last.id, last.label, last.visible], [mine, "Renamed", false]); // the write did happen, to my link
    await updateLink(me.id, mine, { label: "One", position: 0, visible: true });
    // their link id through my profile: an edit, a reorder, a hide; each does nothing to either profile
    const myWas = await snapshot(me);
    for (const change of [{ label: "Taken" }, { position: -1 }, { visible: false }])
      await leavesAlone(them, () => updateLink(me.id, them.links[0], change));
    assert.equal(await snapshot(me), myWas, `${me.name}'s rows changed`);
  },
  async addHit(me, them) {
    await leavesAlone(them, () => addHit(me.id, { ts: now, kind: "view", link: null, ref: "added.test", device: "tablet" }));
    // a click carrying their link id: the route refuses it before here (e2e/edit.spec.ts); stored, it is still only mine
    await leavesAlone(them, () => addHit(me.id, { ts: now, kind: "click", link: String(them.links[0]), ref: "added.test", device: "tablet" }));
    const added = await sql`SELECT profile_id FROM hits WHERE source = 'added.test'`;
    assert.deepEqual(added.map((r) => r.profile_id), [me.id, me.id]);
    await sql`DELETE FROM hits WHERE source = 'added.test'`;
  },
};

before(async () => {
  await recreate(url);
  migrate(url);
  a = await makeProfile("a", "A", ["One", "Two", "Three"]);
  b = await makeProfile("b", "B", ["One", "Two"]);
});
after(async () => { await sql.end(); await api.close(); await drop(url); });

test("every src/db export has an isolation case, or is exempt with its reason", () => {
  const fns = Object.keys(api).filter((k) => typeof api[k as keyof typeof api] === "function");
  for (const name of fns) assert.ok(name in cases || name in exempt, `${name} has no isolation case in src/db/isolation.test.ts`);
  for (const name of [...Object.keys(cases), ...Object.keys(exempt)]) assert.ok(fns.includes(name), `${name} is listed but src/db doesn't export it`);
});

for (const [name, run] of Object.entries(cases))
  test(`${name}: with one profile it reads and changes none of the other's rows`, async () => {
    await run(a, b);
    await run(b, a);
  });

test("A's stats, with B's hits in the same table, equal A's stats alone", async () => {
  const stats = async (p: Side) => summarize(await readHits(p.id, now - 8 * 86_400_000), (await readLinks(p.id, true)).map((l) => String(l.id)), 7, now, "UTC");
  const together = await stats(a);
  assert.equal(together.views, 2);
  assert.deepEqual(together.links.map((l) => l.clicks), [1, 1, 0]);
  assert.deepEqual(together.referrers, [{ name: "a.test", views: 2, share: 1 }]);
  assert.deepEqual((await stats(b)).referrers, [{ name: "b.test", views: 2, share: 1 }]); // B's summary in between, as the page would for user two
  await sql`DELETE FROM hits WHERE profile_id = ${b.id}`;
  assert.deepEqual(await stats(a), together);
});
