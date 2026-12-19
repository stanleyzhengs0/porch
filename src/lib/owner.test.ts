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
