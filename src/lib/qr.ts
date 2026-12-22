// The QR code at /qr (#13), drawn on the server from uqr's matrix. Tested in qr.test.ts by decoding the drawn path.
import { encode } from "uqr";

// The owner's page (#52: /<handle>, so a printed code outlives R2's home page at /) with the marker the beacon reads
// (beacon-script.ts): a scan counts as "QR code" in stats.
export const qrUrl = (base: string, handle: string) => new URL(`/${handle}?qr`, base).href;

// The dark modules as one SVG path, each row's runs one rectangle, inside a quiet zone of four modules (the standard's minimum).
export function qrCode(text: string) {
  const { data, size } = encode(text, { ecc: "M", boostEcc: true, border: 4 });
  let d = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      const start = x;
      while (row[x + 1]) x++;
      d += `M${start} ${y}h${x - start + 1}v1h-${x - start + 1}z`;
    }
  });
  return { size, d };
}
