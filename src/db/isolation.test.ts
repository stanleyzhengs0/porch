// R1 #19: two profiles, and neither can read, count or change the other's rows through any src/db/ function.
// Every case runs both ways (A against B, then B against A), so a read that drops its profile filter fails whichever profile comes first.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import postgres from "postgres";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";
import { summarize, type Hit } from "../lib/stats.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
const api = await import("./index.ts");
const { addHit, authAdapter, profileByHandle, profileOfUser, readHits, readLinks, readProfile, tieFirstProfile, updateLink } = api;
const sql = postgres(url, { onnotice: () => {} });

// Exports that take no profile, so there's nothing to isolate. A new export, of any kind, goes in `cases`, or here with its reason.
// index.ts is the app's only door to the database: db.test.ts fails any app file that imports another src/db/ file.
const exempt: Record<string, string> = {
  firstProfileId: "R1's one owner: finds the page's profile, it doesn't read a profile's rows (R2 looks profiles up by handle)",
  close: "ends the connection; reads and writes nothing",
  ping: "/api/health's select 1; reads no table",
  // R2.1 (#60): profileOfUser and tieFirstProfile take a user and have cases below; this one takes the name in the address
  profileByHandle: "finds the page an address names: only its id and current handle, both public on the page itself; its own test below",
  // R2.3 (#62)
  markBounced: "takes the address a signed bounce names, not a page; its own test below proves it marks only that address's page",
  bouncedPages: "the operator's desk (S20): every page whose address bounces, by handle and time only; its caller checks the operator's session first",
  // R2.4 (#63)
  underLimit: "a form's sender, an address or a network, has no page: it touches only rate_limits, which has no profile_id; its own test below",
  // R2.6 (#65)
  signInLinkLive: "a sign-in link belongs to an address, not a page: it only says yes or no about one link; its own test below",
  // R2.7 (#66)
  handleFree: "takes the name in the address, not a page: it only says yes or no about claiming it; its own test below",
};

type Side = { id: number; handle: string; name: string; links: number[]; device: "phone" | "tablet"; hits: number };
let a: Side, b: Side;
let owned: string[]; // every table with a profile_id column, read from the schema, so a new table is snapshotted with no edit here
const now = Date.now();

// The two profiles differ in every column a read returns, and the last link of each is hidden, so a read that fills
// any column from the other profile, or loses a mode's filter, returns rows that differ from the profile's own.
// But they share what two real creators would: each one's first link is a YouTube link at @shared, and B has a view
// from A's referrer host (in before()), so a read or write keyed by platform, handle or referrer instead of the profile reaches the other.
async function makeProfile(handle: string, name: string, platform: string, timeZone: string, device: Side["device"], shift: number, labels: string[]): Promise<Side> {
  const [{ id }] = await sql`INSERT INTO profiles (handle, name, bio, portrait, portrait_alt, time_zone)
    VALUES (${handle}, ${name}, ${name + "'s bio"}, ${"/" + handle + ".jpg"}, ${name + "'s portrait"}, ${timeZone}) RETURNING id`;
  await sql`INSERT INTO handles (name, profile_id) VALUES (${handle}, ${id}), (${handle + "-old"}, ${id})`; // its name, and one it had
  const links = await sql`INSERT INTO links ${sql(labels.map((label, position) => ({ profile_id: id, platform: position ? platform : "youtube", label: `${name} ${label}`, handle: position ? "@" + handle : "@shared", url: `https://${handle}.test/${position}`, position, visible: position < labels.length - 1 })))} RETURNING id`;
  const ids = links.map((l) => l.id as number);
  for (const [i, ts] of [now - 3_600_000 - shift, now - 60_000 - shift].entries()) {
    await addHit(id, { ts, kind: "view", link: null, ref: `${handle}.test`, device: i ? device : "desktop" });
    await addHit(id, { ts, kind: "click", link: String(ids[i]), ref: `${handle}.test`, device });
  }
  return { id, handle, name, links: ids, device, hits: 4 };
}

// Everything B has, read back through B, and its rows in every table as the database holds them, to the byte.
const snapshot = async (p: Side) => JSON.stringify({
  profile: await readProfile(p.id), links: await readLinks(p.id, true), hits: await readHits(p.id, 0),
  profileRow: await sql`SELECT x::text FROM profiles x WHERE id = ${p.id}`,
  rows: await Promise.all(owned.map((t) => sql`SELECT string_agg(x::text, E'\n' ORDER BY x::text) FROM ${sql(t)} x WHERE profile_id = ${p.id}`)),
});
async function leavesAlone(them: Side, write: () => Promise<unknown>) {
  const was = await snapshot(them);
  await write();
  assert.equal(await snapshot(them), was, `${them.name}'s rows changed`);
}

// One per profile-taking export: called with `me`, it sees none of `them`'s rows and changes none of them.
const cases: Record<string, (me: Side, them: Side) => Promise<void>> = {
  // Each read deep-equals the profile's own rows as stored, every column it returns, read with plain SQL by profile_id.
  async readProfile(me) {
    const [row] = await sql`SELECT handle, name, bio, portrait, portrait_alt AS "portraitAlt", time_zone AS "timeZone" FROM profiles WHERE id = ${me.id}`;
    assert.deepEqual(await readProfile(me.id), { ...row });
  },
  async readLinks(me) {
    for (const [hidden, n] of [[false, me.links.length - 1], [true, me.links.length]] as const) {
      const rows = await sql`SELECT id, platform, label, handle, url, visible FROM links
        WHERE profile_id = ${me.id} ${hidden ? sql`` : sql`AND visible`} ORDER BY position, id`;
      assert.equal(rows.length, n);
      assert.deepEqual(await readLinks(me.id, hidden), rows.map((r) => ({ ...r })), `${me.name}'s links, hidden ${hidden}`);
    }
  },
  async readHits(me) {
    // all of them, then a real window: the last minute's view, click and stray click, not the hour-old ones
    const sorted = (hs: Hit[]) => hs.map((h) => JSON.stringify(h)).sort(); // readHits promises no order
    for (const [since, n] of [[0, me.hits], [now - 1_800_000, 3]]) {
      const rows = await sql`SELECT ts, kind, link_id::text AS link, source AS ref, device FROM hits WHERE profile_id = ${me.id} AND ts >= ${new Date(since)}`;
      assert.equal(rows.length, n, `${me.name}'s hits since ${since}`);
      assert.deepEqual(sorted(await readHits(me.id, since)), sorted(rows.map((r) => ({ ...r, ts: r.ts.getTime() }) as Hit)), `${me.name}'s hits since ${since}`);
    }
  },
  async updateLink(me, them) {
    const [mine] = me.links;
    const myOthers = async () => JSON.stringify((await readLinks(me.id, true)).filter((l) => l.id !== mine));
    const othersWas = await myOthers();
    await leavesAlone(them, () => updateLink(me.id, mine, { label: "Renamed", position: 9, visible: false }));
    assert.equal(await myOthers(), othersWas, `${me.name}'s other links changed`); // the write reaches only the link named
    const last = (await readLinks(me.id, true)).at(-1)!;
    assert.deepEqual([last.id, last.label, last.visible], [mine, "Renamed", false]); // the write did happen, to my link
    await updateLink(me.id, mine, { label: "One", position: 0, visible: true });
    // their link id through my profile: an edit, a reorder, a hide; each does nothing to either profile
    const myWas = await snapshot(me);
    for (const change of [{ label: "Taken" }, { position: -1 }, { visible: false }])
      await leavesAlone(them, () => updateLink(me.id, them.links[0], change));
    assert.equal(await snapshot(me), myWas, `${me.name}'s rows changed`);
  },
  // Auth.js's tables hold logins, not profiles (no profile_id): a sign-in's every write and its sign-out leave both profiles' rows alone.
  async authAdapter(me, them) {
    const adapter = authAdapter();
    const myWas = await snapshot(me);
    await leavesAlone(them, async () => {
      const user = await adapter.createUser!({ id: crypto.randomUUID(), email: `${me.handle}@login.test`, emailVerified: null });
      await adapter.linkAccount!({ userId: user.id, type: "oauth", provider: "github", providerAccountId: String(me.id) });
      const { sessionToken } = await adapter.createSession!({ sessionToken: crypto.randomUUID(), userId: user.id, expires: new Date(now + 86_400_000) });
      assert.equal((await adapter.getSessionAndUser!(sessionToken))?.user.id, user.id);
      await adapter.deleteSession!(sessionToken);
      assert.equal(await adapter.getSessionAndUser!(sessionToken), null);
      await adapter.deleteUser!(user.id);
    });
    assert.equal(await snapshot(me), myWas, `${me.name}'s rows changed`);
  },
  async addHit(me, them) {
    await leavesAlone(them, () => addHit(me.id, { ts: now, kind: "view", link: null, ref: "added.test", device: "tablet" }));
    await leavesAlone(them, () => addHit(me.id, { ts: now, kind: "click", link: String(me.links[1]), ref: "added.test", device: "tablet" }));
    // a click carrying their link id, or no real link id at all, stores nothing
    const myWas = await snapshot(me);
    for (const link of [String(them.links[0]), "youtube", null])
      await leavesAlone(them, () => addHit(me.id, { ts: now, kind: "click", link, ref: "added.test", device: "tablet" }));
    assert.equal(await snapshot(me), myWas, `${me.name}'s rows changed`);
    const added = await sql`SELECT profile_id, kind, link_id::text AS link FROM hits WHERE source = 'added.test' ORDER BY id`;
    assert.deepEqual(added.map((r) => ({ ...r })), [{ profile_id: me.id, kind: "view", link: null }, { profile_id: me.id, kind: "click", link: String(me.links[1]) }]);
    await sql`DELETE FROM hits WHERE source = 'added.test'`;
  },
  // R2.1 (#60): the session's user finds its own page and no other; a user with none finds nothing.
  async profileOfUser(me, them) {
    const [mine, theirs] = await usersFor(me, them);
    try {
      await leavesAlone(them, async () => assert.equal(await profileOfUser(mine), me.id));
      assert.equal(await profileOfUser(theirs), them.id);
      assert.equal(await profileOfUser(crypto.randomUUID()), undefined);
    } finally { await untie(mine, theirs); }
  },
  // R1's seeded page (the first) goes to a user only while it has none; the other page, and a page with a user, never.
  async tieFirstProfile(me, them) {
    const [first, other] = me.id < them.id ? [me, them] : [them, me];
    const [one, two] = [crypto.randomUUID(), crypto.randomUUID()];
    await sql`INSERT INTO users ${sql([{ id: one }, { id: two }])}`;
    try {
      await leavesAlone(other, () => tieFirstProfile(one));
      assert.equal(await profileOfUser(one), first.id);
      await leavesAlone(me, () => leavesAlone(them, () => tieFirstProfile(two)));
      assert.equal(await profileOfUser(two), undefined);
    } finally { await untie(one, two); }
  },
  // R2.3 (#62): both pages use the same key, so a claim or a failure that drops the profile reaches the other's email.
  async claimEmail(me, them) {
    try {
      assert.equal(await api.claimEmail(them.id, "same", "test"), true);
      for (const won of [true, false]) await leavesAlone(them, async () => assert.equal(await api.claimEmail(me.id, "same", "test"), won));
    } finally { await sql`DELETE FROM sent_emails`; }
  },
  async emailFailed(me, them) {
    try {
      for (const p of [me, them]) await api.claimEmail(p.id, "same", "test");
      await leavesAlone(them, () => api.emailFailed(me.id, "same"));
      assert.equal(await api.claimEmail(me.id, "same", "test"), true); // mine failed, so it may go again
      assert.equal(await api.claimEmail(them.id, "same", "test"), false); // theirs went
    } finally { await sql`DELETE FROM sent_emails`; }
  },
  async emailSent(me, them) {
    try {
      for (const p of [me, them]) await api.claimEmail(p.id, "same", "test");
      await leavesAlone(them, () => api.emailSent(me.id, "same"));
      const rows = await sql`SELECT profile_id FROM sent_emails WHERE failed_at IS NULL`;
      assert.deepEqual(rows.map((r) => r.profile_id), [me.id]); // only mine is settled
    } finally { await sql`DELETE FROM sent_emails`; }
  },
  async bouncedEmail(me, them) {
    const [mine, theirs] = await usersFor(me, them);
    try {
      await sql`UPDATE users SET email = id || '@bounce.test', email_bounced_at = now() WHERE id = ${theirs}`;
      await leavesAlone(them, async () => assert.equal(await api.bouncedEmail(me.id), undefined));
      assert.equal(await api.bouncedEmail(them.id), `${theirs}@bounce.test`);
    } finally { await untie(mine, theirs); }
  },
  // R2.5 (#64): a claim adds a name to my page only; their name, claimed through my page, stays theirs, and mine stays mine.
  async claimHandle(me, them) {
    const name = `${me.handle}-new`;
    try {
      for (const typed of [name, name]) await leavesAlone(them, async () => assert.equal(await api.claimHandle(me.id, typed), undefined));
      assert.equal((await profileByHandle(name))?.id, me.id);
      const myWas = await snapshot(me);
      await leavesAlone(them, async () => assert.equal(await api.claimHandle(me.id, `${them.handle}-old`), `Someone just took ${them.handle}-old. Try another.`));
      assert.equal(await snapshot(me), myWas, `${me.name}'s rows changed`);
    } finally { await sql`DELETE FROM handles WHERE name = ${name}`; }
  },
  // R2.8 (#67): a user's page is new, and only theirs: a taken name makes none, five submits at once make one, and a user with a page gets no other.
  async makePage(me, them) {
    const [mine] = await usersFor(me);
    const user = crypto.randomUUID();
    await sql`INSERT INTO users (id) VALUES (${user})`;
    const count = async () => ({ ...(await sql`SELECT (SELECT count(*) FROM profiles)::int AS pages, (SELECT count(*) FROM handles)::int AS names`)[0] });
    const was = await count();
    try {
      await leavesAlone(me, () => leavesAlone(them, async () => {
        assert.equal(await api.makePage(mine, "second-page", "Second"), undefined);
        assert.equal(await api.makePage(user, `${them.handle}-old`, "New"), `Someone just took ${them.handle}-old. Try another.`);
        assert.deepEqual(await count(), was);
        for (const said of await Promise.all([1, 2, 3, 4, 5].map((n) => api.makePage(user, `New.Page${n}`, "New")))) assert.equal(said, undefined);
      }));
      assert.deepEqual(await count(), { pages: was.pages + 1, names: was.names + 1 });
      const id = (await profileOfUser(user))!;
      const { handle, name } = await readProfile(id);
      assert.match(handle, /^new\.page[1-5]$/);
      assert.equal(name, "New");
      assert.deepEqual(await profileByHandle(handle), { id, handle });
    } finally {
      const id = await profileOfUser(user);
      if (id) {
        await sql`DELETE FROM handles WHERE profile_id = ${id}`;
        await sql`DELETE FROM profiles WHERE id = ${id}`;
      }
      await untie(mine, user);
    }
  },
};

// A user for each page, tied to it; untie puts the pages back as they were and removes the users.
async function usersFor(...ps: Side[]) {
  const ids = ps.map(() => crypto.randomUUID());
  await sql`INSERT INTO users ${sql(ids.map((id) => ({ id })))}`;
  for (const [i, p] of ps.entries()) await sql`UPDATE profiles SET user_id = ${ids[i]} WHERE id = ${p.id}`;
  return ids;
}
async function untie(...ids: string[]) {
  await sql`UPDATE profiles SET user_id = NULL WHERE user_id IN ${sql(ids)}`;
  await sql`DELETE FROM users WHERE id IN ${sql(ids)}`;
}

before(async () => {
  await recreate(url);
  migrate(url);
  a = await makeProfile("a", "A", "youtube", "UTC", "phone", 0, ["One", "Two", "Three"]);
  b = await makeProfile("b", "B", "tiktok", "Asia/Tokyo", "tablet", 1000, ["One", "Two"]);
  await addHit(b.id, { ts: now - 7_200_000, kind: "view", link: null, ref: "a.test", device: "tablet" }); // B's visitor came from A's host
  b.hits++;
  // a hit that names the other profile's link (addHit refuses one now; an older row or a bad import could still hold one),
  // so a query that joins hits to links and filters only one side of the join is caught
  for (const [mine, theirs] of [[a, b], [b, a]]) {
    mine.hits++;
    await sql`INSERT INTO hits (profile_id, ts, kind, link_id, source, device) VALUES (${mine.id}, ${new Date(now - 60_000)}, 'click', ${theirs.links[0]}, ${mine.handle + ".test"}, ${mine.device})`;
  }
  owned = (await sql`SELECT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'profile_id' ORDER BY 1`).map((r) => r.table_name);
  assert.deepEqual(owned.filter((t) => ["handles", "hits", "links"].includes(t)), ["handles", "hits", "links"]);
});
after(async () => { await sql.end(); await api.close(); await drop(url); });

test("every src/db export has an isolation case, or is exempt with its reason", () => {
  const fns = Object.keys(api); // functions or not: an exported query object or db handle needs a case too
  for (const name of fns) assert.ok(name in cases || name in exempt, `${name} has no isolation case in src/db/isolation.test.ts`);
  for (const name of [...Object.keys(cases), ...Object.keys(exempt)]) assert.ok(fns.includes(name), `${name} is listed but src/db doesn't export it`);
});

for (const [name, run] of Object.entries(cases))
  test(`${name}: with one profile it reads and changes none of the other's rows`, async () => {
    await run(a, b);
    await run(b, a);
  });

// R2.1 (#60): profileByHandle's exemption. A name finds its own page only, by any name it has or had, in any case.
test("profileByHandle: each page's names find that page and no other", async () => {
  for (const p of [a, b]) for (const name of [p.handle, p.handle.toUpperCase(), p.handle + "-old"])
    assert.deepEqual(await profileByHandle(name), { id: p.id, handle: p.handle }, name);
  assert.equal(await profileByHandle("nobody"), undefined);
});

// R2.3 (#62): the exemptions of markBounced and bouncedPages.
test("markBounced: a bounce marks only the page whose address it names", async () => {
  const ids = await usersFor(a, b);
  try {
    await sql`UPDATE users SET email = id || '@bounce.test' WHERE id IN ${sql(ids)}`;
    await leavesAlone(b, () => api.markBounced(`${ids[0]}@bounce.test`));
    assert.equal(await api.bouncedEmail(a.id), `${ids[0]}@bounce.test`);
    assert.equal(await api.bouncedEmail(b.id), undefined);
    assert.deepEqual((await api.bouncedPages()).map((p) => p.handle), [a.handle]);
  } finally { await untie(...ids); }
});

// R2.4 (#63): underLimit's exemption.
test("underLimit: counting a form's sender changes no page's rows", async () => {
  assert.ok(!owned.includes("rate_limits"));
  await leavesAlone(a, () => leavesAlone(b, () => api.underLimit("test", "a@limit.test", 1, "day")));
});

// R2.6 (#65): signInLinkLive's exemption. It answers for the one address and token it is given, leaves the link usable, and touches no page.
test("signInLinkLive: only the link's own address and token, until it expires, changing no page's rows", async () => {
  assert.ok(!owned.includes("verification_tokens"));
  await leavesAlone(a, () => leavesAlone(b, async () => {
    await authAdapter().createVerificationToken!({ identifier: "a@link.test", token: "hash-a", expires: new Date(Date.now() + 60_000) });
    await authAdapter().createVerificationToken!({ identifier: "b@link.test", token: "hash-b", expires: new Date(Date.now() - 1000) });
    for (let i = 0; i < 2; i++) assert.equal(await api.signInLinkLive("a@link.test", "hash-a"), true);
    assert.equal(await api.signInLinkLive("b@link.test", "hash-a"), false);
    assert.equal(await api.signInLinkLive("a@link.test", "hash-b"), false);
    assert.equal(await api.signInLinkLive("b@link.test", "hash-b"), false, "expired");
    assert.equal((await authAdapter().useVerificationToken!({ identifier: "a@link.test", token: "hash-a" }))?.identifier, "a@link.test");
    assert.equal(await api.signInLinkLive("a@link.test", "hash-a"), false, "used");
  }));
});

// R2.7 (#66): handleFree's exemption. A name a page has or had isn't free, nor is a deleted, held, reserved or too short one; asking changes no page's rows.
test("handleFree: only a name nobody has, had or can't have, changing no page's rows", async () => {
  const hash = createHmac("sha256", process.env.HANDLE_HASH_KEY ?? "").update("gone-name").digest("hex");
  await sql`INSERT INTO retired_handles (hash) VALUES (${hash})`;
  try {
    await leavesAlone(a, () => leavesAlone(b, async () => {
      assert.equal(await api.handleFree("free-name"), true);
      for (const name of ["a-old", "b-old", "gone-name", "instagram", "settings", "ab"]) assert.equal(await api.handleFree(name), false, name);
    }));
  } finally { await sql`DELETE FROM retired_handles WHERE hash = ${hash}`; }
});

test("A's stats, with B's hits in the same table, equal A's stats alone", async () => {
  const stats = async (p: Side) => summarize(await readHits(p.id, now - 8 * 86_400_000), (await readLinks(p.id, true)).map((l) => String(l.id)), 7, now, "UTC");
  const together = await stats(a);
  assert.equal(together.views, 2);
  assert.deepEqual(together.links.map((l) => l.clicks), [1, 1, 0]); // the stray click on B's link counts for none of A's links
  assert.deepEqual(together.referrers, [{ name: "a.test", views: 2, share: 1 }]);
  assert.deepEqual((await stats(b)).referrers, [{ name: "b.test", views: 2, share: 2 / 3 }, { name: "a.test", views: 1, share: 1 / 3 }]); // B's summary in between, as the page would for user two
  await sql`DELETE FROM hits WHERE profile_id = ${b.id}`;
  assert.deepEqual(await stats(a), together);
});
