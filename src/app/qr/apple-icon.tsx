import { ImageResponse } from "next/og";
import { firstProfileId, readProfile } from "@/db";
import { porchUrl } from "@/lib/env";
import { qrCode, qrUrl } from "@/lib/qr";

// /qr's Home Screen icon: the code itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export const dynamic = "force-dynamic"; // PORCH_URL is set at run time, not at build

export default async function Icon() {
  const id = await firstProfileId();
  const me = id && (await readProfile(id));
  if (!me) return new Response(null, { status: 404 });
  const { size: n, d } = qrCode(qrUrl(porchUrl(), me.handle)); // the same code as /qr's
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#fff" }}>
      <svg width={180} height={180} viewBox={`0 0 ${n} ${n}`}><path d={d} fill="#161616" /></svg>
    </div>,
    size,
  );
}
