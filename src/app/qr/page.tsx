import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { firstProfileId, readProfile } from "@/db";
import { porchUrl } from "@/lib/env";
import { qrCode, qrUrl } from "@/lib/qr";

export const dynamic = "force-dynamic"; // PORCH_URL and the name are read at request time, not baked in at build

// Shown in person, never found by search; on the Home Screen it opens full screen (apple-icon.tsx is its icon).
export const metadata: Metadata = { title: "QR code", robots: { index: false }, appleWebApp: { capable: true, title: "QR code" } };

export default async function Qr() {
  const id = await firstProfileId();
  const me = id && (await readProfile(id));
  if (!me) notFound();
  const address = `${new URL(porchUrl()).host}/${me.handle}`;
  const { size, d } = qrCode(qrUrl(porchUrl(), me.handle));
  return (
    <main className="qr">
      <svg className="code" role="img" aria-label={`QR code for ${address}`} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges">
        <path d={d} />
      </svg>
      <div className="who">
        <h1>{me.name}</h1>
        <p className="where">{address}</p>
      </div>
    </main>
  );
}
