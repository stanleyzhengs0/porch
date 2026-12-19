// `npm run db:seed`: the first profile and its links from src/config/porch.ts. Does nothing once the profile is there,
// so a second run never overwrites what the owner has changed since.
import { porch } from "../config/porch.ts";
import { close, db } from "./client.ts";
import { links, profiles } from "./schema.ts";

export const firstHandle = "stanley";

export async function seed() {
  await db().transaction(async (tx) => {
    const [p] = await tx.insert(profiles).values({
      handle: firstHandle, name: porch.name, bio: porch.bio, portrait: porch.portrait.src, portraitAlt: porch.portrait.alt,
      signature: porch.signature, timeZone: porch.timeZone,
    }).onConflictDoNothing().returning({ id: profiles.id }); // the handle is its only unique column
    if (!p) return;
    await tx.insert(links).values(porch.links.map((l, position) => ({
      profileId: p.id, platform: l.platform, label: l.label, handle: l.handle, line: l.says, url: l.href, position,
    })));
  });
}

if (import.meta.main) { await seed(); await close(); }
