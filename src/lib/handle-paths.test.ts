// R2.5 QA (#64): names that aren't a route's own but whose address the app or Next answers itself, and look-alikes of the people who run it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { brand } from "./brand.ts";
import { handleProblem } from "./handle.ts";

test("HAN-2: a name the proxy or Next answers instead of its page is taken", () => {
  for (const name of ["admin.sam", "login.sam", "ops.sam", "Admin.json", "404", "500", "maya.rsc", "maya.prefetch.rsc"])
    assert.match(handleProblem(name) ?? "free", / is taken\. Try /, name);
});

test("HAN-2: names that only look close to those are free", () => {
  for (const name of ["adminsam", "sam.admin", "sam-login", "about.maya", "page.turner", "501", "rsc.maya", "maya.json"]) assert.equal(handleProblem(name), undefined, name);
});

test("HAN-3: a held name's web address, and the names of the people who run this, are held", () => {
  const own = brand.name.toLowerCase();
  for (const name of ["instagram.com", "1nstagram.c0m", "whitehouse.gov", "yahoo", "steam", "administrator", "m0derator", "security", "billing", `${own}-support`, `${own}.official`])
    assert.match(handleProblem(name) ?? "free", / is held for its owner\./, name);
  for (const name of ["maya.com", "comet", "security-sam"]) assert.equal(handleProblem(name), undefined, name);
});
