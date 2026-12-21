// `npm run db:seed`: the first profile and its links from src/config/porch.ts. Does nothing once the profile is there,
// so a second run never overwrites what the owner has changed since.
import { porch } from "../config/porch.ts";
import { close, db } from "./client.ts";
import { links, profiles } from "./schema.ts";
import { isReserved } from "../lib/reserved.ts";

export const firstHandle = "stanley";

// The one place a profile is made (R1); a reserved handle is refused before anything is written.
export async function seed(handle = firstHandle) {
  if (isReserved(handle)) throw new Error(`The handle "${handle}" is a reserved name (src/lib/reserved.ts)`);
  await db().transaction(async (tx) => {
    const [p] = await tx.insert(profiles).values({
      handle, name: porch.name, bio: porch.bio, portrait: porch.portrait.src, portraitAlt: porch.portrait.alt,
      signature: porch.signature, timeZone: porch.timeZone,
    }).onConflictDoNothing().returning({ id: profiles.id }); // the handle is its only unique column
    if (!p) return;
    await tx.insert(links).values(porch.links.map((l, position) => ({
      profileId: p.id, platform: l.platform, label: l.label, handle: l.handle, line: l.says, url: l.href, position,
    })));
  });
}

if (import.meta.main) { await seed(); await close(); }
