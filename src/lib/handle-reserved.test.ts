// R2.5 (#64), HAN-2: no handle can be one of the app's own addresses. The names are read from src/app, public/ and the spec's §2,
// so a new one that isn't in src/lib/reserved.ts fails here. handleProblem: see handle-chars.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { handleProblem } from "./handle.ts";
import { isReserved } from "./reserved.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const taken = (name: string) => `${name} is taken. Try ${name}-1 or add a word.`;

function refused(name: string, from: string) {
  assert.ok(isReserved(name), `${from}: "${name}" isn't in src/lib/reserved.ts`);
  const words = handleProblem(name);
  // a name that couldn't be a handle anyway (qr is too short) may say that instead
  if (name.length >= 3 && name.length <= 30 && /^[a-z0-9]+([._-][a-z0-9]+)*$/i.test(name)) assert.equal(words?.toLowerCase(), taken(name).toLowerCase(), from);
  else assert.ok(words, `${from}: "${name}" can be claimed`);
}

// Route groups and slots are looked into; dot files, _private folders and [dynamic] segments serve no fixed name (as in reserved.test.ts).
const routes = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  /^[._[]/.test(e.name) ? [] : e.isDirectory() && /^[(@]/.test(e.name) ? routes(join(dir, e.name)) : [e.name.replace(/\.(tsx?|jsx?|css)$/, "")]);

test("HAN-2: every top-level route in src/app is taken, in S7's words", () => {
  const names = routes(join(root, "src/app"));
  assert.ok(names.includes("login"));
  for (const name of names) refused(name, `src/app/${name}`);
});

test("HAN-2: every file and folder in public/ is taken, by the name it is served under", () => {
  const names = readdirSync(join(root, "public")).filter((f) => !f.startsWith("."));
  assert.ok(names.includes("me.jpg"));
  for (const name of names) refused(name, `public/${name}`);
});

test("HAN-2: every route planned in the spec's §2 is taken", () => {
  const spec = readFileSync(join(root, "docs/app/requirements.md"), "utf8");
  const screens = spec.slice(spec.indexOf("\n## 2. "), spec.indexOf("\n## 3. ")).split("\n").filter((l) => l.startsWith("#### S"));
  const names = new Set(screens.flatMap((l) => [...l.matchAll(/`\/([a-z0-9][a-z0-9._-]*)/g)].map((m) => m[1])));
  for (const name of ["signup", "login", "welcome", "admin", "qr", "report", "ops", "terms", "privacy", "signups"]) assert.ok(names.has(name), `the spec's headings no longer name /${name}`);
  for (const name of names) refused(name, `§2's /${name}`);
});

test("HAN-2: capitals don't get round it", () => {
  for (const name of ["Login", "WELCOME", "Me.JPG"]) refused(name, name);
});

test("HAN-2: a name that only contains one of ours can be claimed", () => {
  for (const name of ["welcome-1", "my.login", "reporter"]) assert.equal(handleProblem(name), undefined, name);
});
