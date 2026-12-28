// BRAND-1: the product's name and address are written in src/lib/brand.ts and nowhere else in src/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

const src = fileURLToPath(new URL("../", import.meta.url));
const brand = join(src, "lib/brand.ts");
const self = fileURLToPath(import.meta.url);
const name = ["Out", "ro"].join(""), address = ["outro", "link"].join(".");
const files = (readdirSync(src, { recursive: true }) as string[]).map((f) => join(src, f)).filter((f) => /\.(tsx?|css|json|md)$/.test(f));

test("src/lib/brand.ts holds the name and the address", () => {
  const text = readFileSync(brand, "utf8");
  assert.ok(text.includes(`"${name}"`), "the name");
  assert.ok(text.includes(address), "the address");
});

test("no other file in src/ writes the name or the address", () => {
  for (const f of files.filter((f) => f !== brand && f !== self)) {
    const text = readFileSync(f, "utf8");
    assert.ok(!text.includes(name), `${relative(src, f)} writes the name`);
    assert.ok(!text.toLowerCase().includes(address), `${relative(src, f)} writes the address`);
  }
});

test("no screen still names the product Porch", () => {
  for (const f of files.filter((f) => f.endsWith(".tsx"))) assert.doesNotMatch(readFileSync(f, "utf8"), /\bPorch\b|porch\.link/, relative(src, f));
});
