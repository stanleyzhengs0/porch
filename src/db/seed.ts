// `npm run db:seed`: the first profile and its links from src/config/porch.ts. Does nothing once any profile is there,
// so a second run never overwrites what the owner has changed since, nor adds a second profile beside one with an older handle (#52).
import { porch } from "../config/porch.ts";
import { close, db } from "./client.ts";
import { handles, links, profiles } from "./schema.ts";
import { isReserved } from "../lib/reserved.ts";

// The one place a profile is made (R1); a reserved handle is refused before anything is written.
export async function seed(handle: string = porch.handle) {
  if (isReserved(handle)) throw new Error(`The handle "${handle}" is a reserved name (src/lib/reserved.ts)`);
  await db().transaction(async (tx) => {
    if ((await tx.select({ id: profiles.id }).from(profiles).limit(1)).length) return; // seeded already, under any handle
    const [p] = await tx.insert(profiles).values({
      handle, name: porch.name, bio: porch.bio, portrait: porch.portrait.src, portraitAlt: porch.portrait.alt,
      timeZone: porch.timeZone,
    }).onConflictDoNothing().returning({ id: profiles.id }); // the handle is its only unique column
    if (!p) return;
    await tx.insert(handles).values({ name: handle.toLowerCase(), profileId: p.id });
    await tx.insert(links).values(porch.links.map((l, position) => ({
      profileId: p.id, platform: l.platform, label: l.label, handle: l.handle, url: l.href, position,
    })));
  });
}

if (import.meta.main) { await seed(); await close(); }
