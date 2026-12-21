import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { isReserved } from "./reserved.ts";

test("the plan's names and the common ones are reserved", () => {
  for (const name of ["admin", "api", "login", "logout", "signup", "signin", "stats", "settings", "help", "about", "pricing",
    "terms", "privacy", "account", "dashboard", "www", "static", "assets"])
    assert.ok(isReserved(name), `${name} isn't reserved`);
});

// A handle is served at /<handle>, so every top-level entry of src/app (and what Next serves beside them) is taken.
test("every top-level route in src/app is reserved", () => {
  const app = new URL("../app/", import.meta.url);
  for (const entry of [...readdirSync(app), "_next", "favicon.ico", "opengraph-image", "icon"]) {
    const route = entry.replace(/\.[^.]*$/, ""); // icon.svg is /icon.svg, page.tsx is no route but costs nothing to hold
    assert.ok(isReserved(route), `src/app/${entry}: "${route}" isn't in src/lib/reserved.ts`);
  }
});

test("case and surrounding dots and dashes don't get round it", () => {
  for (const name of ["Admin", "ADMIN", "admin.", ".admin", "-admin-", "Stats..", "--API"]) assert.ok(isReserved(name), name);
  for (const name of ["stanley", "administrator", "my-stats", "a.dmin", ""]) assert.equal(isReserved(name), false, name);
});
