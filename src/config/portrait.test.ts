import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

// A JPEG's header is a run of segments; APP1 holds Exif (camera, location) and XMP, APP13 Photoshop's IPTC, COM a comment.
test("no photo in public/ carries metadata (#38)", () => {
  const all = readdirSync("public", { recursive: true, encoding: "utf8" });
  // only JPEGs are read below, so a photo in another format is refused, not passed unchecked
  assert.deepEqual(all.filter((f) => /\.(png|apng|webp|avif|hei[cf]s?|tiff?|gif|bmp|jxl|jp2|jfif|dng|raw)$/i.test(f)), [], "save photos as .jpg");
  const photos = all.filter((f) => /\.jpe?g$/i.test(f));
  assert.ok(photos.includes("me.jpg"));
  for (const f of photos) {
    const b = readFileSync(`public/${f}`);
    for (let i = 2; b[i + 1] !== 0xda; i += 2 + b.readUInt16BE(i + 2)) {
      assert.equal(b[i], 0xff, `${f}: not a segment at ${i}`);
      assert.ok(![0xe1, 0xed, 0xfe].includes(b[i + 1]), `${f} has a metadata segment, ff${b[i + 1].toString(16)}`);
    }
  }
});
