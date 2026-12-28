import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isReserved } from "./reserved.ts";

test("the plan's names and the common ones are reserved", () => {
  for (const name of ["admin", "api", "login", "qr", "logout", "signup", "signin", "stats", "settings", "help", "about", "pricing",
    "terms", "privacy", "account", "dashboard", "www", "static", "assets"])
    assert.ok(isReserved(name), `${name} isn't reserved`);
});

// What src/app serves at its top level: route groups and slots are looked into, since `(site)/pricing` is /pricing;
// dot files, `_private` folders and dynamic segments (R2's `[handle]`) serve no fixed name.
const routes = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  /^[._[]/.test(e.name) ? [] : e.isDirectory() && /^[(@]/.test(e.name) ? routes(join(dir, e.name)) : [e.name]);

// A handle is served at /<handle>, so every name src/app serves at its top level (and what Next serves beside them) is taken:
// icon.svg as /icon.svg and as icon, opengraph-image.tsx as opengraph-image (source files, .css too, aren't served under their own name), page.tsx as page (no route, but costs nothing to hold).
// Next's metadata files are served under another name: robots.ts is /robots.txt.
const servedAs: Record<string, string> = { robots: "robots.txt", sitemap: "sitemap.xml", manifest: "manifest.webmanifest" };

test("every top-level route in src/app is reserved, by its served name and its stem", () => {
  for (const entry of [...routes(fileURLToPath(new URL("../app/", import.meta.url))), "_next", "favicon.ico", "opengraph-image", "icon"])
    for (const name of new Set([entry.replace(/\.(tsx?|jsx?|css)$/, ""), entry.replace(/\..*$/, ""), servedAs[entry.replace(/\..*$/, "")] ?? entry.replace(/\..*$/, "")]))
      assert.ok(isReserved(name), `src/app/${entry}: "${name}" isn't in src/lib/reserved.ts`);
});

test("the walk looks into route groups and slots, and skips what serves no fixed name", () => {
  const dir = mkdtempSync(join(tmpdir(), "porch-app-"));
  for (const f of ["(owner)/blog/page.tsx", "@modal/photo/page.tsx", "[handle]/page.tsx", "_parts/x.tsx", "icon.svg"]) {
    mkdirSync(join(dir, dirname(f)), { recursive: true });
    writeFileSync(join(dir, f), "");
  }
  writeFileSync(join(dir, ".DS_Store"), "");
  try { assert.deepEqual(routes(dir).sort(), ["blog", "icon.svg", "photo"]); } finally { rmSync(dir, { recursive: true }); }
});

test("case and surrounding dots and dashes don't get round it", () => {
  for (const name of ["Admin", "ADMIN", "admin.", ".admin", "-admin-", "Stats..", "--API"]) assert.ok(isReserved(name), name);
  for (const name of ["stanley", "administrator", "my-stats", "a.dmin", ""]) assert.equal(isReserved(name), false, name);
});
