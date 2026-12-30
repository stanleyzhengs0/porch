// R2.5 (#64), HAN-3: well-known names (src/lib/held.ts) are held for their owners, however they are dressed up, in S7's words.
// {support address} is SUPPORT_EMAIL (docs/app/local-proof.md). handleProblem: see handle-chars.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.SUPPORT_EMAIL = "help@support.test"; // before the import, whenever the code reads it
await import("./held.ts"); // the list's home
const { handleProblem } = await import("./handle.ts");

const held = (name: string) => assert.equal(handleProblem(name), `${name} is held for its owner. If that's you, write to help@support.test.`);

const examples: [what: string, names: string[]][] = [
  ["large brands", ["google", "apple", "amazon", "nike"]],
  ["platforms", ["instagram", "tiktok", "youtube", "facebook"]],
  ["public bodies", ["nasa", "fbi", "unicef"]],
  ["the product's own words", ["porch", "support", "official"]],
  ["separators removed", ["n.i.k.e", "tik_tok", "you-tube", "off.i-c_ial"]],
  ["0 for o", ["g00gle", "faceb0ok", "p0rch"]],
  ["1 for l", ["goog1e", "app1e"]],
  ["1 for i", ["n1ke", "t1ktok", "1nstagram"]],
  ["l for i, and i for l", ["lnstagram", "nlke", "googie", "appie"]],
  ["3 for e", ["appl3", "youtub3"]],
  ["5 for s", ["na5a", "5upport"]],
  ["several at once, with separators", ["t1k-t0k", "0ff1c1a1", "5.upp0rt", "g0_0g.l3"]],
];
for (const [what, names] of examples)
  for (const name of names) test(`HAN-3: ${what}: ${name} is held`, () => held(name));

test("HAN-3: capitals don't get round it", () => {
  assert.match(handleProblem("NASA") ?? "", /^nasa is held for its owner\. If that's you, write to help@support\.test\.$/i);
});

test("HAN-3: a name that only contains a held one can be claimed", () => {
  for (const name of ["pineapple", "porchlight", "maya.clay"]) assert.equal(handleProblem(name), undefined, name);
});
