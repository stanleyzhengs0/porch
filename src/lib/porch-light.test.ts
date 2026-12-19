import { test } from "node:test";
import assert from "node:assert/strict";
import { porchLight } from "./porch-light.ts";

const ny = "America/New_York";

test("on in the evening, with the owner's time", () => {
  assert.deepEqual(porchLight(new Date("2026-12-19T03:01:00Z"), ny), { on: true, words: "Porch light’s on · 10:01 pm for me" });
});

test("on from 7 am", () => {
  assert.equal(porchLight(new Date("2026-12-18T12:00:00Z"), ny).on, true);
  assert.equal(porchLight(new Date("2026-12-18T11:59:00Z"), ny).on, false);
});

test("off from 11 pm, through midnight", () => {
  assert.deepEqual(porchLight(new Date("2026-12-19T04:00:00Z"), ny), { on: false, words: "Porch light’s off · 11:00 pm for me" });
  assert.equal(porchLight(new Date("2026-12-19T05:30:00Z"), ny).on, false);
});

test("follows daylight saving", () => {
  // 7:00 am EDT is 11:00 UTC in July
  assert.equal(porchLight(new Date("2026-07-01T11:00:00Z"), ny).on, true);
});
