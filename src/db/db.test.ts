// R1 #17: the schema, the migration, the seed and the hit functions, on a throwaway Postgres database of their own.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { getTableColumns } from "drizzle-orm";
import { recreate, drop, migrate, withDatabase } from "./fresh.ts";
import { accounts, sessions, users } from "./schema.ts";

const url = withDatabase(process.env.DATABASE_URL!, `porch_test_${process.pid}`);
process.env.DATABASE_URL = url; // the client reads it on first use
const { addHit, readHits, firstProfileId, readProfile, readLinks, updateLink } = await import("./index.ts");
const { seed } = await import("./seed.ts");
const { isReserved } = await import("../lib/reserved.ts");
const { close } = await import("./client.ts");
const sql = postgres(url, { onnotice: () => {} });

before(async () => { await recreate(url); migrate(url); });
after(async () => { await sql.end(); await close(); await drop(url); });

test("the migration makes profiles, links and hits, each tied to a profile", async () => {
  const cols = await sql`SELECT table_name, column_name, is_nullable FROM information_schema.columns WHERE table_schema = 'public'`;
  const of = (t: string) => cols.filter((c) => c.table_name === t).map((c) => c.column_name).sort();
  assert.deepEqual(of("profiles"), ["bio", "handle", "id", "name", "portrait", "portrait_alt", "theme", "time_zone", "user_id"]);
  assert.deepEqual(of("links"), ["handle", "id", "label", "platform", "position", "profile_id", "url", "visible"]);
  assert.deepEqual(of("hits"), ["device", "id", "kind", "link_id", "profile_id", "source", "ts"]);
  assert.deepEqual(of("handles"), ["created_at", "name", "profile_id"]); // R2.1 (#60)
  for (const t of ["links", "hits", "handles"]) {
    assert.equal(cols.find((c) => c.table_name === t && c.column_name === "profile_id")!.is_nullable, "NO", `${t}.profile_id`);
    const [fk] = await sql`SELECT ccu.table_name, ccu.column_name FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON kcu.constraint_name = tc.constraint_name
      JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = ${t} AND kcu.column_name = 'profile_id'`;
    assert.deepEqual({ ...fk }, { table_name: "profiles", column_name: "id" }, `${t}.profile_id references profiles`);
  }
});

test("a handle is unique whatever its case", async () => {
  const row = { name: "x", bio: "", portrait: "", portrait_alt: "", time_zone: "UTC" };
  await sql`INSERT INTO profiles ${sql({ ...row, handle: "Case" })}`;
  await assert.rejects(sql`INSERT INTO profiles ${sql({ ...row, handle: "cASE" })}`, /unique/);
  await sql`DELETE FROM profiles WHERE lower(handle) = 'case'`;
});

// #38 drops two columns: a database seeded before it must come through with every other value it had.
test("the settled look's migration runs on a database with rows, losing only the two dropped columns (#38)", async () => {
  const old = withDatabase(url, `porch_test_${process.pid}_rows`);
  await recreate(old);
  const sql = postgres(old, { onnotice: () => {} });
  try {
    const all = readdirSync("drizzle").filter((f) => f.endsWith(".sql")).sort();
    const at = all.findIndex((f) => f.startsWith("0002"));
    assert.ok(at > 0, "no migration 0002");
    const run = async (some: string[]) => { for (const f of some) await sql.unsafe(readFileSync(join("drizzle", f), "utf8")); };
    await run(all.slice(0, at));
    const me = { handle: "stanley", name: "S", bio: "b", portrait: "/me.jpg", portrait_alt: "a", time_zone: "America/New_York", theme: "default" };
    const link = { profile_id: 1, platform: "youtube", label: "YouTube", handle: "@s", url: "https://example.com/", position: 0, visible: true };
    await sql`INSERT INTO profiles ${sql({ ...me, signature: "S" })}`;
    await sql`INSERT INTO links ${sql({ ...link, line: "l" })}`;
    await sql`INSERT INTO hits (profile_id, ts, kind, link, source, device) VALUES (1, now(), 'click', '1', 'instagram.com', 'phone')`;
    await sql`INSERT INTO users (id, name, email) VALUES ('u', 'S', 's@login.test')`;
    await sql`INSERT INTO accounts (user_id, type, provider, provider_account_id) VALUES ('u', 'oauth', 'github', '4242')`;
    await sql`INSERT INTO sessions (session_token, user_id, expires) VALUES ('t', 'u', now())`;
    const rest = () => Promise.all(["hits", "users", "accounts", "sessions"].map(async (t) => (await sql`SELECT x::text FROM ${sql(t)} x`).map((r) => r.x)));
    const was = await rest();
    assert.deepEqual(was.map((rows) => rows.length), [1, 1, 1, 1]);
    await run(all.slice(at, at + 1));
    assert.deepEqual(await rest(), was);
    assert.deepEqual((await sql`SELECT * FROM profiles`).map((r) => ({ ...r })), [{ id: 1, ...me }]);
    assert.deepEqual((await sql`SELECT * FROM links`).map((r) => ({ ...r })), [{ id: 1, ...link }]);
  } finally { await sql.end(); await drop(old); }
});

// R2.1 (#60): a database from before accounts keeps every page's name, in handles, and every click's link, as link_id.
test("the accounts migrations run on a database with rows: handles from every handle, link_id from every click's own link", async () => {
  const old = withDatabase(url, `porch_test_${process.pid}_accounts`);
  await recreate(old);
  const sql = postgres(old, { onnotice: () => {} });
  try {
    const all = readdirSync("drizzle").filter((f) => f.endsWith(".sql")).sort();
    const at = all.findIndex((f) => f.startsWith("0003"));
    assert.ok(at > 0, "no migration 0003");
    const run = async (some: string[]) => { for (const f of some) await sql.unsafe(readFileSync(join("drizzle", f), "utf8")); };
    await run(all.slice(0, at));
    const row = { bio: "", portrait: "", portrait_alt: "", time_zone: "UTC" };
    await sql`INSERT INTO profiles ${sql([{ ...row, name: "S", handle: "Stanley" }, { ...row, name: "O", handle: "other" }])}`;
    await sql`INSERT INTO links (profile_id, platform, label, handle, url, position) VALUES (1, 'youtube', 'YouTube', '@s', 'https://example.com/', 0)`;
    // a view, a click on profile 1's own link, and a stray: profile 2's click naming profile 1's link
    await sql`INSERT INTO hits (profile_id, ts, kind, link, source, device) VALUES (1, now(), 'view', NULL, 'a.test', 'phone'), (1, now(), 'click', '1', 'b.test', 'phone'), (2, now(), 'click', '1', 'c.test', 'phone')`;
    await run(all.slice(at));
    assert.deepEqual((await sql`SELECT name, profile_id FROM handles ORDER BY profile_id`).map((r) => ({ ...r })), [{ name: "stanley", profile_id: 1 }, { name: "other", profile_id: 2 }]);
    assert.deepEqual((await sql`SELECT source, link_id FROM hits ORDER BY id`).map((r) => ({ ...r })), [{ source: "a.test", link_id: null }, { source: "b.test", link_id: 1 }, { source: "c.test", link_id: null }]);
    assert.deepEqual((await sql`SELECT user_id FROM profiles`).map((r) => r.user_id), [null, null]);
  } finally { await sql.end(); await drop(old); }
});

test("migrating again changes nothing and exits 0", async () => {
  const tables = () => sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1`;
  const was = await tables();
  migrate(url); // throws on a non-zero exit
  assert.deepEqual(await tables(), was);
});

// Before the seed's own test, so a refusal that still writes shows there too, as a second profile.
test("the seed refuses a reserved handle, naming it, and writes nothing (#20)", async () => {
  const count = async () => (await sql`SELECT (SELECT count(*) FROM profiles) + (SELECT count(*) FROM links) AS n`)[0].n;
  const was = await count();
  for (const handle of ["admin", "Stats", "api.", "-login-", "favicon.ico", "icon.svg"])
    await assert.rejects(seed(handle), (e: Error) => e.message.includes(`"${handle}"`), handle);
  assert.equal(await count(), was);
});

// #52: the owner's page is /<handle>, so it is lowercase and never one of the app's own names.
test("the owner's handle is lowercase and no reserved name", async () => {
  const { porch } = await import("../config/porch.ts");
  assert.equal(porch.handle, porch.handle.toLowerCase());
  assert.equal(isReserved(porch.handle), false, porch.handle);
});

test("the seed makes the first profile and its three links from the config, once", async () => {
  const { porch } = await import("../config/porch.ts");
  await seed();
  await seed();
  const profiles = await sql`SELECT * FROM profiles`;
  assert.equal(profiles.length, 1);
  const { handle, name, bio, portrait, portrait_alt, time_zone } = profiles[0];
  assert.deepEqual({ handle, name, bio, portrait, portrait_alt, time_zone },
    { handle: "stanleyzheng", name: porch.name, bio: porch.bio, portrait: porch.portrait.src, portrait_alt: porch.portrait.alt, time_zone: porch.timeZone });
  const links = await sql`SELECT platform, label, handle, url, position, visible FROM links ORDER BY position`;
  assert.deepEqual(links.map((l) => ({ ...l })), porch.links.map((l, i) => ({ platform: l.platform, label: l.label, handle: l.handle, url: l.href, position: i, visible: true })));
  assert.equal(await firstProfileId(), profiles[0].id);
  assert.deepEqual((await sql`SELECT name, profile_id FROM handles`).map((r) => ({ ...r })), [{ name: "stanleyzheng", profile_id: profiles[0].id }]); // its name, in handles too (R2.1)
});

// #52 QA: a database seeded before the handle changed holds `stanley`; a second seed must not add `stanleyzheng` beside it.
test("the seed does nothing once any profile exists, whatever its handle", async () => {
  const count = async () => (await sql`SELECT (SELECT count(*) FROM profiles) AS p, (SELECT count(*) FROM links) AS l`)[0];
  await sql`UPDATE profiles SET handle = 'stanley'`;
  try {
    const was = await count();
    await seed();
    assert.deepEqual(await count(), was);
    assert.deepEqual((await sql`SELECT handle FROM profiles`).map((r) => r.handle), ["stanley"]);
  } finally {
    await sql`UPDATE profiles SET handle = 'stanleyzheng'`;
  }
});

test("a hit is stored under its profile, and only that profile reads it back", async () => {
  const mine = await firstProfileId();
  const [{ id: other }] = await sql`INSERT INTO profiles (handle, name, bio, portrait, portrait_alt, time_zone)
    VALUES ('other', 'Other', '', '', '', 'UTC') RETURNING id`;
  const ts = Date.now();
  const yt = String((await readLinks(mine))[0].id); // a click names its link by id (#18)
  await addHit(mine, { ts, kind: "click", link: yt, ref: "instagram.com", device: "phone" });
  await addHit(other, { ts, kind: "view", link: null, ref: "other.test", device: "desktop" });
  assert.deepEqual(await readHits(mine, ts - 1000), [{ ts, kind: "click", link: yt, ref: "instagram.com", device: "phone" }]);
  assert.deepEqual((await readHits(other, ts - 1000)).map((h) => h.ref), ["other.test"]);
  assert.deepEqual(await readHits(mine, ts + 1), []);
  const [row] = await sql`SELECT profile_id, source FROM hits WHERE link_id::text = ${yt}`;
  assert.deepEqual({ ...row }, { profile_id: mine, source: "instagram.com" });
});

test("the page's profile and its links, visible ones in position order, read fresh after a change (#18)", async () => {
  const { porch } = await import("../config/porch.ts");
  const mine = await firstProfileId();
  assert.deepEqual(await readProfile(mine), { handle: porch.handle, name: porch.name, bio: porch.bio, portrait: porch.portrait.src, portraitAlt: porch.portrait.alt, timeZone: porch.timeZone });
  const [yt, tt, ig] = await readLinks(mine, true);
  assert.deepEqual([yt, tt, ig].map((l) => [l.label, l.handle, l.url, l.visible]), porch.links.map((l) => [l.label, l.handle, l.href, true]));
  await updateLink(mine, ig.id, { position: -1, label: "Insta" });
  await updateLink(mine, tt.id, { visible: false });
  assert.deepEqual((await readLinks(mine)).map((l) => l.label), ["Insta", "YouTube"]);
  assert.deepEqual((await readLinks(mine, true)).map((l) => l.label), ["Insta", "YouTube", "TikTok"]);
  const [{ id: other }] = await sql`SELECT id FROM profiles WHERE handle = 'other'`;
  assert.equal(await readProfile(other + 100), undefined);
  assert.deepEqual(await readLinks(other), []);
  await updateLink(other, yt.id, { label: "Theirs" }); // another profile's link id changes nothing
  assert.equal((await readLinks(mine))[1].label, "YouTube");
  // only the named columns change: a request body passed straight through can't move a link to another profile
  await updateLink(mine, ig.id, { position: 2, label: "Instagram", profileId: other } as Parameters<typeof updateLink>[2]);
  assert.deepEqual((await readLinks(mine, true)).map((l) => l.label), ["YouTube", "TikTok", "Instagram"]);
  await updateLink(mine, tt.id, { visible: true });
});

test("the config is only the seed's input: no page, route or component imports it (#18)", () => {
  const users = files("src").filter((f) => !f.startsWith(join("src", "config")) && f !== join("src", "db", "seed.ts") && !f.endsWith(".test.ts"));
  for (const f of users) assert.ok(!/config\/porch/.test(readFileSync(f, "utf8")), `${f} imports src/config/porch.ts`);
});

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|tsx|mjs)$/.test(e.name) ? [join(dir, e.name)] : []));

test("SQLite is gone", () => {
  const gone = ["node:" + "sqlite", "PORCH" + "_DB"]; // split so this file doesn't find itself
  for (const f of [...files("src"), ...files("e2e")]) for (const word of gone) assert.ok(!readFileSync(f, "utf8").includes(word), `${f} mentions ${word}`);
  assert.throws(() => readFileSync("src/lib/store.ts"));
});

test("the first look's parts are gone: no code or style names them (#38)", () => {
  const self = join("src", "db", "db.test.ts");
  for (const f of [...files("src"), ...files("e2e"), ...files("tools"), join("src", "app", "globals.css")].filter((f) => f !== self))
    for (const gone of [/porch-?light/i, /lightline/, /delafield/i, /--(sig|dot|off)\b/, /\.(sig|dot)\b/, /className="(sig|dot)\b/, /\bsays:/])
      assert.ok(!gone.test(readFileSync(f, "utf8")), `${f} still has ${gone}`);
});

// The two functions that take no profile, and why. authAdapter's reason holds only while Auth.js's tables carry no profile_id;
// the tests below fail if R2 gives one of them a profile, so the exemption is looked at again then.
const noProfile: Record<string, string> = {
  firstProfileId: "R1's one owner: finds the page's profile, it reads no profile's rows",
  ping: "/api/health's select 1: reads no table",
  authAdapter: "Auth.js's users, accounts and sessions: logins, not profiles (no profile_id; isolation.test.ts proves it touches no profile's rows)",
  // R2.1 (#60): the three that find which page, so they can't take it first; isolation.test.ts covers each
  profileOfUser: "finds the page a signed-in user owns, from the session's user id: the id every /admin read and write then takes",
  tieFirstProfile: "gives R1's seeded page, while it has no user, to the operator's user, once",
  profileByHandle: "finds the page an address names, from the name in the URL: only its id and current handle",
  // R2.3 (#62)
  markBounced: "takes the address a signed bounce names, not a page; isolation.test.ts proves it marks only that address's page",
  bouncedPages: "the operator's desk (S20): every page whose address bounces, by handle and time only; its caller checks the operator's session first",
  // R2.4 (#63)
  underLimit: "a form's sender, an address or a network, has no page: it touches only rate_limits, which has no profile_id",
  // R2.6 (#65)
  signInLinkLive: "a sign-in link belongs to an address, not a page: it reads only verification_tokens, which has no profile_id (the test below)",
  // R2.7 (#66)
  handleFree: "takes the name in the address, not a page: whether anyone may claim it, yes or no",
  // R2.8 (#67)
  makePage: "makes a signed-in user's page, which has no id until then; isolation.test.ts proves it touches no other page",
};
const authTables = { users, accounts, sessions };

test("authAdapter's exemption holds: Auth.js's tables have no profile_id, in the schema or the database", async () => {
  for (const [name, t] of Object.entries(authTables))
    assert.ok(!Object.values(getTableColumns(t)).some((c) => c.name === "profile_id") && !("profileId" in t), `${name} gained profile_id: authAdapter's exemption in db.test.ts no longer holds`);
  const owned = (await sql`SELECT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'profile_id'`).map((r) => r.table_name);
  for (const name of Object.keys(authTables)) assert.ok(!owned.includes(name), `${name} has a profile_id column: authAdapter's exemption in db.test.ts no longer holds`);
});

test("signInLinkLive's exemption holds: verification_tokens has no profile_id", async () => {
  const cols = (await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'verification_tokens' ORDER BY 1`).map((r) => r.column_name);
  assert.deepEqual(cols, ["expires", "identifier", "token"]);
});

test("only src/db talks to the database, and its every function takes the profile first", () => {
  for (const f of ["src", "e2e", "tools"].flatMap(files).filter((f) => !f.startsWith(join("src", "db")))) {
    // from "x", import "x" and import("x"): every way a file can reach a module
    const imports = [...readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]);
    for (const i of imports) assert.ok(!/^(drizzle-orm|postgres)(\/|$)|db\/(client|schema)/.test(i), `${f} imports ${i}`);
    // the app's one door is @/db (index.ts), so every function it can call has an isolation case (#19); e2e and tools may use the test helpers
    if (f.startsWith("src")) for (const i of imports) assert.ok(!/(^|\/)db\/(?!index(\.ts)?$)/.test(i), `${f} imports ${i}: app code imports only @/db`);
  }
  const api = readFileSync("src/db/index.ts", "utf8");
  const fns = [...api.matchAll(/export (?:(?:async )?function (\w+)\(|const (\w+) = (?:async )?\(?)(\w*)/g)]
    .map(([, fn, arrow, arg]) => [fn ?? arrow, arg]).filter(([name]) => !(name in noProfile));
  for (const name of Object.keys(noProfile)) assert.match(api, new RegExp(`export (async )?function ${name}\\(`), `${name} is exempt but src/db/index.ts doesn't export it`);
  assert.ok(fns.length >= 2);
  for (const [name, first] of fns) assert.equal(first, "profileId", `${name}'s first argument`);
});

test("the reset refuses any database that isn't on this machine", async () => {
  for (const url of ["postgresql://u:p@ep-cool-1234-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require", "postgres://u@db.example.com/porch"])
    for (const run of [drop, recreate]) await assert.rejects(run(url), /only on localhost/);
});
