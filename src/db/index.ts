// Every read and write of the database. Each takes the profile's id first, so no query can reach another profile's rows; except
// firstProfileId (finds R1's one profile), ping (/api/health's select 1), authAdapter (Auth.js's users, accounts and sessions, which have no profile; db.test.ts checks it),
// the three that find a page: from the session's user (profileOfUser, tieFirstProfile) or the address (profileByHandle), makePage (a user's page has no id yet), handleFree (a name no page has),
// R2.3's two that start from an address or the operator's desk (markBounced, bouncedPages), underLimit (a form's sender has no page), and signInLinkLive (a sign-in link has none yet).
import { createHmac, randomBytes } from "node:crypto";
import { and, asc, eq, gt, gte, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import type { Hit } from "../lib/stats.ts";
import { handleProblem, takenWords } from "../lib/handle.ts";
import { db } from "./client.ts";

export { close } from "./client.ts";
import { accounts, handles, hits, links, profiles, rateLimits, retiredHandles, sentEmails, sessions, users, verificationTokens } from "./schema.ts";

// shortcut: one owner, so the page's profile is the first one, kept once found; R2's handles look it up by handle instead.
let first: number | undefined;
export async function firstProfileId() {
  if (first) return first; // saves a query per hit; two cold requests both store the same id, so the race is harmless
  const [p] = await db().select({ id: profiles.id }).from(profiles).orderBy(asc(profiles.id)).limit(1);
  return (first = p?.id); // undefined: not seeded yet (npm run db:seed)
}

// /api/health's `select 1`: reads no table.
export async function ping() {
  await db().execute(sql`select 1`);
}

// The page a signed-in user owns: the id every /admin read and write takes (src/auth.ts's owner()), never one from the request.
export async function profileOfUser(userId: string) {
  const [p] = await db().select({ id: profiles.id }).from(profiles).where(eq(profiles.userId, userId));
  return p?.id;
}

// R1's seeded page has no user until the owner's next session read gives it theirs; a page that has a user keeps it.
export async function tieFirstProfile(userId: string) {
  await db().update(profiles).set({ userId })
    .where(and(isNull(profiles.userId), eq(profiles.id, sql`(SELECT min(${profiles.id}) FROM ${profiles})`)));
}

// The page a name in the address names, by any name it has or had: its id and its current handle, nothing else.
export async function profileByHandle(name: string) {
  if (!/^[\w.-]+$/.test(name)) return; // from anyone's address bar or beacon: no name has another character, and Postgres throws on a NUL
  const [p] = await db().select({ id: profiles.id, handle: profiles.handle })
    .from(handles).innerJoin(profiles, eq(profiles.id, handles.profileId)).where(eq(handles.name, name.toLowerCase()));
  return p;
}

// Only a hash of a deleted account's name is kept (retired_handles). The key is set in production (env.ts).
const retiredHash = (name: string) => createHmac("sha256", process.env.HANDLE_HASH_KEY ?? "").update(name).digest("hex");

// S3, S7 and S25: whether a lowercase name can be claimed. claimHandle still has the last word.
export async function handleFree(name: string) {
  if (handleProblem(name) || (await profileByHandle(name))) return false;
  return !(await db().select().from(retiredHandles).where(eq(retiredHandles.hash, retiredHash(name)))).length;
}

// HAN-1 to HAN-4: gives the page the name, stored lowercase, and returns undefined; or writes nothing and returns S7's words.
// The primary key settles a race: one insert wins. A name the page already has is still its own.
export async function claimHandle(profileId: number, typed: string) {
  return db().transaction((tx) => claim(tx, profileId, typed));
}
type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
async function claim(tx: Tx, profileId: number, typed: string) {
  const problem = handleProblem(typed);
  if (problem) return problem;
  const name = typed.toLowerCase();
  const won = await tx.insert(handles).values({ name, profileId })
    .onConflictDoUpdate({ target: handles.name, set: { profileId }, setWhere: eq(handles.profileId, profileId) }).returning({ name: handles.name });
  if (!won.length) return `Someone just took ${name}. Try another.`;
  // After the insert, which waits for an account being deleted to let go of the name: by now its hash is there to see.
  const retired = await tx.select().from(retiredHandles).where(eq(retiredHandles.hash, retiredHash(name)));
  if (!retired.length) return;
  await tx.delete(handles).where(and(eq(handles.profileId, profileId), eq(handles.name, name)));
  return takenWords(name);
}

// HAN-8: the user's page and its first name, in one transaction; or writes nothing and returns S7's words. A user who has a page keeps it as it is.
export async function makePage(userId: string, typed: string, name: string) {
  return db().transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update"); // one submit at a time, so the second sees the first's page
    if ((await tx.select({ id: profiles.id }).from(profiles).where(eq(profiles.userId, userId))).length) return;
    // The name first, so a refused one leaves no page: its foreign key waits for the commit (drizzle/0004).
    await tx.execute(sql`SET CONSTRAINTS ALL DEFERRED`);
    const [{ id }] = await tx.execute<{ id: number }>(sql`SELECT nextval(pg_get_serial_sequence('profiles', 'id'))::int AS id`);
    const problem = await claim(tx, id, typed);
    if (problem) return problem;
    // shortcut: every new page counts its days in UTC until S10 lets its creator set the time zone (EDIT-6)
    await tx.insert(profiles).values({ id, userId, handle: typed.toLowerCase(), name, bio: "", portrait: "", portraitAlt: "", timeZone: "UTC" });
  });
}

export async function readProfile(profileId: number) {
  const [p] = await db().select({ handle: profiles.handle, name: profiles.name, bio: profiles.bio, portrait: profiles.portrait, portraitAlt: profiles.portraitAlt, timeZone: profiles.timeZone })
    .from(profiles).where(eq(profiles.id, profileId));
  return p;
}

// The page's links in position order; `hidden` adds the hidden ones, for stats.
export async function readLinks(profileId: number, hidden = false) {
  return db().select({ id: links.id, platform: links.platform, label: links.label, handle: links.handle, url: links.url, visible: links.visible })
    .from(links).where(and(eq(links.profileId, profileId), hidden ? undefined : eq(links.visible, true))).orderBy(asc(links.position), asc(links.id));
}

export async function updateLink(profileId: number, linkId: number, change: Partial<{ label: string; position: number; visible: boolean }>) {
  const { label, position, visible } = change; // only these columns: a whole request body passed in can't move a link to another profile
  await db().update(links).set({ label, position, visible }).where(and(eq(links.profileId, profileId), eq(links.id, linkId)));
}

// A view always goes in; a click only on one of this profile's own links, so another profile's link id stores nothing.
export async function addHit(profileId: number, h: Hit) {
  await db().execute(sql`INSERT INTO ${hits} (profile_id, ts, kind, link_id, source, device)
    SELECT ${profileId}::int, ${new Date(h.ts).toISOString()}::timestamptz, ${h.kind}, mine.id, ${h.ref}, ${h.device}
    FROM (SELECT 1) one LEFT JOIN ${links} mine ON mine.id::text = ${h.link} AND mine.profile_id = ${profileId}::int
    WHERE ${h.kind} = 'view' OR mine.id IS NOT NULL`);
}

export async function readHits(profileId: number, since: number): Promise<Hit[]> {
  const rows = await db().select({ ts: hits.ts, kind: hits.kind, link: sql<string | null>`${hits.linkId}::text`, ref: hits.source, device: hits.device })
    .from(hits).where(and(eq(hits.profileId, profileId), gte(hits.ts, new Date(since))));
  return rows.map((r) => ({ ...r, ts: r.ts.getTime() }));
}

// Auth.js's reads and writes of users, accounts, sessions and sign-in links; none touches a profile's rows. A function, so the client still opens on first query.
export function authAdapter(): ReturnType<typeof DrizzleAdapter> {
  return {
    ...DrizzleAdapter(db(), { usersTable: users, accountsTable: accounts, sessionsTable: sessions, verificationTokensTable: verificationTokens }),
    // In any case: GitHub gives an address as its holder typed it, a link's is lowercase, and both are one account.
    async getUserByEmail(email) {
      const [u] = await db().select().from(users).where(sql`lower(${users.email}) = lower(${email})`);
      return u ? { ...u, email: u.email! } : null;
    },
  };
}

// Whether a sign-in link still works, without using it up (S6): Auth.js's own useVerificationToken deletes the row it finds.
export async function signInLinkLive(email: string, tokenHash: string) {
  const found = await db().select({ expires: verificationTokens.expires }).from(verificationTokens)
    .where(and(eq(verificationTokens.identifier, email), eq(verificationTokens.token, tokenHash), gt(verificationTokens.expires, new Date())));
  return found.length > 0;
}

// MAIL-1: takes the key for one email about the page, true only for the one caller that should send it: the first, or the next after a
// failed send. One statement, so retries at the same moment can't both win. Until emailSent, the row counts as failed from 5 minutes on, so
// a send cut off midway (a crash) goes again instead of being lost.
const unlessSent = sql`now() + interval '5 minutes'`;
export async function claimEmail(profileId: number, key: string, kind: string) {
  const won = await db().insert(sentEmails).values({ profileId, key, kind, failedAt: unlessSent })
    .onConflictDoUpdate({ target: [sentEmails.profileId, sentEmails.key], set: { sentAt: sql`now()`, failedAt: unlessSent }, setWhere: sql`${sentEmails.failedAt} <= now()` })
    .returning({ key: sentEmails.key });
  return won.length > 0;
}

// The provider took it: no later claim of this key sends it again.
export async function emailSent(profileId: number, key: string) {
  await db().update(sentEmails).set({ failedAt: null }).where(and(eq(sentEmails.profileId, profileId), eq(sentEmails.key, key)));
}

// The provider refused it: the next claim of this key may send it again.
export async function emailFailed(profileId: number, key: string) {
  await db().update(sentEmails).set({ failedAt: sql`now()` }).where(and(eq(sentEmails.profileId, profileId), eq(sentEmails.key, key)));
}

// MAIL-3: the page's user's address, while it bounces (the banner on /admin); undefined while it doesn't.
export async function bouncedEmail(profileId: number) {
  const [u] = await db().select({ email: users.email }).from(profiles).innerJoin(users, eq(users.id, profiles.userId))
    .where(and(eq(profiles.id, profileId), isNotNull(users.emailBouncedAt)));
  return u?.email ?? undefined;
}

// A signed bounce (src/lib/mail.ts) names an address, not a page: each login holding it is marked, once, keeping the first time.
export async function markBounced(email: string) {
  await db().update(users).set({ emailBouncedAt: sql`now()` }).where(and(sql`lower(${users.email}) = lower(${email})`, isNull(users.emailBouncedAt)));
}

// The desk's "Couldn't email" (S20), for the operator only: each page whose user's address bounces, oldest first.
export async function bouncedPages() {
  return db().select({ handle: profiles.handle, at: users.emailBouncedAt }).from(profiles).innerJoin(users, eq(users.id, profiles.userId))
    .where(isNotNull(users.emailBouncedAt)).orderBy(asc(users.emailBouncedAt), asc(profiles.id));
}

// The limiter for forms anyone can send: counts one use of the form `what` by `who` (an email address or a network), and says whether it is
// within `max` for this hour or day (UTC). A form asks it first, and does nothing on false. `who` is stored only as a salted hash.
// shortcut: clock hours, not a sliding window, so a burst across the turn of the hour can reach twice `max`.
export async function underLimit(what: string, who: string, max: number, per: "hour" | "day", at?: Date) {
  return db().transaction(async (tx) => {
    // One at a time, so a day changes once; held for a few quick statements. A server that freezes holding it is cut off, and a call that
    // can't have it in 2 s throws: the form says so rather than hang.
    await tx.execute(sql`SELECT set_config('lock_timeout', '2s', true), set_config('idle_in_transaction_session_timeout', '5s', true)`);
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('rate_limits'))`);
    // The database's clock, the same for every server; `at` is for tests.
    const now = at ?? new Date(Number((await tx.execute<{ ms: string }>(sql`SELECT extract(epoch FROM clock_timestamp()) * 1000 AS ms`))[0].ms));
    const today = now.toISOString().slice(0, 10);
    let [row] = await tx.select().from(rateLimits).where(and(gte(rateLimits.day, today), eq(rateLimits.key, "salt")));
    if (!row) {
      // The day's first use: the days before go, salt and all.
      await tx.delete(rateLimits).where(lt(rateLimits.day, today));
      [row] = await tx.insert(rateLimits).values({ day: today, key: "salt", salt: randomBytes(32).toString("hex") }).returning();
    }
    // A call from a day already over counts in the new day's first hour: nothing brings the old day's rows back.
    const hour = row.day === today ? now.getUTCHours() : 0;
    const key = `${what}:${per === "hour" ? hour : "day"}:${createHmac("sha256", row.salt!).update(who.trim().toLowerCase()).digest("hex")}`;
    const [{ count }] = await tx.insert(rateLimits).values({ day: row.day, key, count: 1 })
      .onConflictDoUpdate({ target: [rateLimits.day, rateLimits.key], set: { count: sql`${rateLimits.count} + 1` } })
      .returning({ count: rateLimits.count });
    return count <= max;
  });
}
