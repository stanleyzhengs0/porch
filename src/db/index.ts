// Every read and write of the database. Each takes the profile's id first, so no query can reach another profile's rows.
import { and, asc, eq, gte } from "drizzle-orm";
import type { Hit } from "../lib/stats.ts";
import { db } from "./client.ts";

export { close } from "./client.ts";
import { hits, profiles } from "./schema.ts";

// shortcut: one owner, so the page's profile is the first one, kept once found; R2's handles look it up by handle instead.
let first: number | undefined;
export async function firstProfileId() {
  if (first) return first; // saves a query per hit; two cold requests both store the same id, so the race is harmless
  const [p] = await db().select({ id: profiles.id }).from(profiles).orderBy(asc(profiles.id)).limit(1);
  if (!p) throw new Error("no profile: run npm run db:seed");
  return (first = p.id);
}

export async function addHit(profileId: number, h: Hit) {
  await db().insert(hits).values({ profileId, ts: new Date(h.ts), kind: h.kind, link: h.link, source: h.ref, device: h.device });
}

export async function readHits(profileId: number, since: number): Promise<Hit[]> {
  const rows = await db().select({ ts: hits.ts, kind: hits.kind, link: hits.link, ref: hits.source, device: hits.device })
    .from(hits).where(and(eq(hits.profileId, profileId), gte(hits.ts, new Date(since))));
  return rows.map((r) => ({ ...r, ts: r.ts.getTime() }));
}
