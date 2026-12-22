// Every read and write of the database. Each takes the profile's id first, so no query can reach another profile's rows; except
// firstProfileId (finds R1's one profile), ping (/api/health's select 1) and authAdapter (Auth.js's users, accounts and sessions, which have no profile; db.test.ts checks it).
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import type { Hit } from "../lib/stats.ts";
import { db } from "./client.ts";

export { close } from "./client.ts";
import { accounts, hits, links, profiles, sessions, users } from "./schema.ts";

// shortcut: only seed() calls isReserved; R2's create and rename must call it too, after a [a-z0-9._-] charset check (whitespace, Unicode lookalikes, fullwidth, empty, public/ files).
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
  await db().execute(sql`INSERT INTO ${hits} (profile_id, ts, kind, link, source, device)
    SELECT ${profileId}::int, ${new Date(h.ts).toISOString()}::timestamptz, ${h.kind}, ${h.link}, ${h.ref}, ${h.device}
    WHERE ${h.kind} = 'view' OR EXISTS (SELECT 1 FROM ${links} WHERE ${links.id}::text = ${h.link} AND ${links.profileId} = ${profileId}::int)`);
}

export async function readHits(profileId: number, since: number): Promise<Hit[]> {
  const rows = await db().select({ ts: hits.ts, kind: hits.kind, link: hits.link, ref: hits.source, device: hits.device })
    .from(hits).where(and(eq(hits.profileId, profileId), gte(hits.ts, new Date(since))));
  return rows.map((r) => ({ ...r, ts: r.ts.getTime() }));
}

// Auth.js's reads and writes of users, accounts and sessions; none touches a profile's rows. A function, so the client still opens on first query.
export function authAdapter() {
  return DrizzleAdapter(db(), { usersTable: users, accountsTable: accounts, sessionsTable: sessions });
}
