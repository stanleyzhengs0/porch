import { test } from "node:test";
import assert from "node:assert/strict";
import jsQR from "jsqr";
import { qrCode, qrUrl } from "./qr.ts";

// The drawn path back to pixels, as a phone's camera would see it: `scale` px a module, dark modules black on white.
function raster({ size, d }: { size: number; d: string }, scale = 6) {
  const w = size * scale, px = new Uint8ClampedArray(w * w * 4).fill(255);
  const dark = new Set<string>();
  for (const [, x, y, run] of d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
    for (let i = 0; i < +run; i++) dark.add(`${+x + i},${y}`);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++)
    if (dark.has(`${Math.floor(x / scale)},${Math.floor(y / scale)}`)) px.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3);
  return { px, w, dark };
}

test("the code encodes PORCH_URL/<handle> with the QR marker, and a decoder reads it back", () => {
  for (const base of ["https://porch.link", "https://porch.link/", "http://localhost:3000"]) {
    const url = qrUrl(base, "stanleyzheng");
    assert.equal(url, `${new URL(base).origin}/stanleyzheng?qr`); // #52: the owner's page, not /, so a printed code outlives R2
    const { px, w } = raster(qrCode(url));
    assert.equal(jsQR(px, w, w)?.data, url, base);
  }
});

test("the full quiet zone: four light modules on every side", () => {
  const code = qrCode(qrUrl("https://porch.link", "stanleyzheng"));
  const { dark } = raster(code, 1);
  for (const key of dark) {
    const [x, y] = key.split(",").map(Number);
    assert.ok(x >= 4 && y >= 4 && x < code.size - 4 && y < code.size - 4, `dark module at ${key} in the quiet zone`);
  }
  assert.ok(dark.has("4,4") && dark.has(`${code.size - 5},4`) && dark.has(`4,${code.size - 5}`), "the finder patterns' corners sit just inside it");
});
