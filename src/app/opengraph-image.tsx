import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { firstProfileId, profileByHandle, readProfile } from "@/db";

export const alt = "A Polaroid portrait beside the name and bio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The share card: the Polaroid beside the name and bio, on the page's paper. Drawn per request, from the database.
export default async function Card({ params }: { params: Promise<{ handle?: string }> }) {
  await connection();
  const handle = (await params)?.handle; // / has none
  const id = handle === undefined ? await firstProfileId() : (await profileByHandle(handle))?.id;
  const me = id && (await readProfile(id));
  if (!me) return new Response(null, { status: 404 });
  const bio = [...me.bio].length > 140 ? `${[...me.bio].slice(0, 139).join("").trimEnd()}…` : me.bio; // by characters, so an emoji is never cut in half // four lines at most, so a long bio stays on the card
  const photo = me.portrait && `data:image/jpeg;base64,${(await readFile(join(process.cwd(), "public", me.portrait))).toString("base64")}`;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 72, padding: "0 96px", background: "#f3f3f2", color: "#161616" }}>
      <div style={{ display: "flex", flexDirection: "column", padding: "28px 28px 84px", background: "#e8eaed" }}>
        {photo
          ? <img src={photo} width={360} height={360} alt="" />
          : <div style={{ width: 360, height: 360, display: "flex", alignItems: "center", justifyContent: "center", background: "#d4d7db", fontSize: 180 }}>{[...me.name][0]?.toUpperCase()}</div>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, flex: 1 }}>
        <div style={{ fontSize: 76, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.05 }}>{me.name}</div>
        <div style={{ fontSize: 34, color: "#5c5c5a", lineHeight: 1.35 }}>{bio}</div>
      </div>
    </div>,
    size,
  );
}
