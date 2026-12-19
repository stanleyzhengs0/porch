import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { porch } from "@/config/porch";

export const alt = `${porch.name}'s links`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The share card: the Polaroid beside the name, on the page's paper.
export default async function Card() {
  const photo = `data:image/jpeg;base64,${(await readFile(join(process.cwd(), "public", porch.portrait.src))).toString("base64")}`;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 72, padding: "0 96px", background: "#f3f3f2", color: "#161616" }}>
      <div style={{ display: "flex", flexDirection: "column", padding: "28px 28px 84px", background: "#e8eaed" }}>
        <img src={photo} width={360} height={360} alt="" />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 76, fontWeight: 600, letterSpacing: "-0.03em" }}>{porch.name}</div>
        <div style={{ fontSize: 34, color: "#5c5c5a" }}>{porch.links.map((l) => l.label).join(" · ")}</div>
      </div>
    </div>,
    size,
  );
}
