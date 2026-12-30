// R2.5 (#64), HAN-1: which names can be a handle, in S7's words (docs/app/requirements.md).
// handleProblem(typed) in src/lib/handle.ts: S7's words for a name nobody can claim, or undefined for one that may be claimed.
// It asks no database: src/db/handle-claim.test.ts and handle-race.test.ts cover claiming.
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleProblem } from "./handle.ts";

const length = "Use 3 to 30 characters.";
const characters = "Use letters, numbers, dots, dashes and underscores, starting and ending with a letter or number.";

const table: [what: string, typed: string, words: string | undefined][] = [
  ["letters", "maya", undefined],
  ["a dot", "maya.clay", undefined],
  ["a dash", "northpier-coffee", undefined],
  ["an underscore", "sam_okoro", undefined],
  ["separators apart from each other", "a-b_c.d", undefined],
  ["a number first and last", "7maya7", undefined],
  ["numbers only", "2468", undefined],
  ["capitals, stored lowercase", "Maya.Clay", undefined],
  ["3 characters", "a-b", undefined],
  ["30 characters", "m".repeat(30), undefined],

  ["nothing", "", length],
  ["2 characters", "ma", length],
  ["31 characters", "m".repeat(31), length],

  ["a space", "maya clay", characters],
  ["a tab", "maya\tclay", characters],
  ["an accent", "josé", characters],
  ["an accent as its own character", "jose\u0301", characters],
  ["a Cyrillic look-alike", "m\u0430ya", characters],
  ["all Cyrillic look-alikes", "\u0441\u043e\u0440\u0435", characters],
  ["a Greek look-alike", "n\u03bfor", characters],
  ["full-width letters", "\uff4d\uff41\uff59\uff41", characters],
  ["full-width numbers", "maya\uff11\uff12", characters],
  ["an emoji", "maya😀", characters],
  ["an invisible character", "ma\u200bya", characters],
  ["a slash", "maya/clay", characters],
  ["an @", "@maya", characters],
  ["a percent sign", "maya%20clay", characters],
  ["a dot first", ".maya", characters],
  ["a dash first", "-maya", characters],
  ["an underscore first", "_maya", characters],
  ["a dot last", "maya.", characters],
  ["a dash last", "maya-", characters],
  ["an underscore last", "maya_", characters],
  ["two dots together", "maya..clay", characters],
  ["two dashes together", "maya--clay", characters],
  ["two underscores together", "maya__clay", characters],
  ["two different separators together", "maya.-clay", characters],
];

for (const [what, typed, words] of table)
  test(`HAN-1: ${what} is ${words ? "refused" : "allowed"}: ${JSON.stringify(typed)}`, () => assert.equal(handleProblem(typed), words));
