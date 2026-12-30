// R2.7 QA (#66): the letter an empty Polaroid shows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { firstLetter } from "./first-letter.ts";

test("a name's first letter as a reader sees it: whole, capital, and never a space", () => {
  for (const [name, letter] of [["maya", "M"], ["  maya", "M"], ["élodie", "É"], ["e\u0301lodie", "É"], ["ßeta", "ß"], ["7up", "7"], ["🇫🇷 Paris", "🇫🇷"], ["👩‍🎤 Ada", "👩‍🎤"], ["שרה", "ש"], ["жанна", "Ж"], ["\u200bmaya", "M"], ["\u202e\u200f maya", "M"], ["", ""], ["   ", ""]])
    assert.equal(firstLetter(name), letter, JSON.stringify(name));
});
