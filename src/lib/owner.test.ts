import { test } from "node:test";
import assert from "node:assert/strict";
import { isOwner } from "./owner.ts";

const basic = (s: string) => `Basic ${Buffer.from(s, "utf8").toString("base64")}`;

test("the right password lets the owner in, any user name", () => {
  assert.equal(isOwner(basic("owner:s3cret"), "s3cret"), true);
  assert.equal(isOwner(basic(":s3cret"), "s3cret"), true);
});

test("wrong, missing or malformed is refused, never thrown", () => {
  assert.equal(isOwner(basic("owner:nope"), "s3cret"), false);
  assert.equal(isOwner(null, "s3cret"), false);
  assert.equal(isOwner("Basic !!!", "s3cret"), false);
  assert.equal(isOwner("Bearer abc", "s3cret"), false);
  assert.equal(isOwner(basic("no colon"), "s3cret"), false);
});

test("no password set means nobody, not everybody", () => {
  assert.equal(isOwner(basic("owner:"), undefined), false);
  assert.equal(isOwner(basic("owner:"), ""), false);
});

test("a colon or non-ASCII in the password still works", () => {
  assert.equal(isOwner(basic("owner:a:b"), "a:b"), true);
  assert.equal(isOwner(basic("owner:pässwörd"), "pässwörd"), true);
});

// The proxy's comment promises a second gate: each /admin page checks the owner itself, first thing, so a rewrite or a
// matcher slip that skips the proxy still gets a 404. A JSX page can't run under node --test and nothing in e2e reaches a page
// around the proxy, so this reads the source.
// shortcut: a source check of the page's first line, until #21's session check can be called as a function and tested so.
test("every page under /admin checks the owner itself before anything else", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const pages = readdirSync("src/app/admin", { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)page\.tsx$/.test(f));
  assert.ok(pages.length >= 1);
  const first = /export default async function \w+\([^)]*\)[^{]*\{\s*if \(!isOwner\(\(await headers\(\)\)\.get\("authorization"\), process\.env\.PORCH_STATS_PASSWORD\)\) notFound\(\);/;
  for (const f of pages) assert.match(readFileSync(`src/app/admin/${f}`, "utf8"), first, `src/app/admin/${f} doesn't check the owner first`);
});
