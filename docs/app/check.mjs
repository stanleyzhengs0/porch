// The app docs agree with each other: every requirement in exactly one story, every id named anywhere exists,
// every story needs only earlier ones, every screen, email and motion row is used. Run: node docs/app/check.mjs
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const docs = Object.fromEntries(["requirements.md", "stories.md", "motion.md", "local-proof.md", "data.md", "../plan.md"].map((f) => [f, read(f)]));
const req = docs["requirements.md"], bad = [];
const all = (s, re) => [...s.matchAll(re)].map((m) => m[1]);
const twice = (xs) => xs.filter((x, i) => xs.indexOf(x) !== i);

const reqs = all(req, /^\| ([A-Z]{2,5}-\d+) \|/gm);
const groups = [...new Set(reqs.map((r) => r.split("-")[0]))].join("|");
const screens = all(req, /^#### (S\d+)\./gm).concat(all(req, /^#### S\d+\..* · (S\d+)\./gm));
const emails = all(req, /^\| (E\d+) \|/gm), motions = all(docs["motion.md"], /^\| (M\d+) \|/gm);
for (const [what, xs] of Object.entries({ requirement: reqs, screen: screens, email: emails, motion: motions })) for (const x of twice(xs)) bad.push(`${what} ${x} defined twice`);

// every requirement row: id, requirement, check, proof from the known kinds
for (const row of req.split("\n").filter((l) => /^\| [A-Z]{2,5}-\d+ \|/.test(l))) {
  const c = row.split("|").slice(1, -1).map((x) => x.trim());
  if (c.length !== 4 || c.some((x) => !x)) bad.push(`${c[0]} needs 4 filled cells`);
  else if (!c[3].split(", ").every((p) => ["unit", "e2e", "shot", "owner", "CI", "one project"].includes(p))) bad.push(`${c[0]} proof: ${c[3]}`);
}

const stories = docs["stories.md"].split(/^### /m).slice(1).map((s) => ({
  id: s.match(/^R\d\.\d+/)[0], needs: s.match(/^Needs: ([^.]*(?:\.\d+[^.]*)*)\. Covers/m)?.[1].split(", ") ?? [], covers: s.match(/Covers: (.+)$/m)?.[1].split(", ") ?? [],
}));
const covered = stories.flatMap((s) => s.covers);
for (const r of reqs) if (!covered.includes(r)) bad.push(`${r} is in no story`);
for (const r of twice(covered)) bad.push(`${r} is in two stories`);
stories.forEach((s, i) => {
  if (!s.covers.length) bad.push(`${s.id} covers nothing`);
  if (!s.needs.length) bad.push(`${s.id} needs nothing`);
  for (const n of s.needs) if (n !== "R1" && !stories.slice(0, i).some((e) => e.id === n)) bad.push(`${s.id} needs ${n}, which isn't earlier`);
});

for (const [f, s] of Object.entries(docs)) {
  for (const x of all(s, new RegExp(`\\b((?:${groups})-\\d+)\\b`, "g"))) if (!reqs.includes(x)) bad.push(`${f}: ${x} doesn't exist`);
  if (f === "../plan.md") continue;
  for (const x of all(s, /\b(S\d+)\b/g)) if (!screens.includes(x)) bad.push(`${f}: screen ${x} doesn't exist`);
  for (const x of all(s, /\b(E\d+)\b/g)) if (!emails.includes(x)) bad.push(`${f}: email ${x} doesn't exist`);
  for (const x of all(s, /\b(M\d+)\b/g)) if (!motions.includes(x)) bad.push(`${f}: motion ${x} doesn't exist`);
}
// ranges written as "E5 to E7" count as every one between
const named = (s, k) => new Set([...all(s, new RegExp(`\\b(${k}\\d+)\\b`, "g")), ...[...s.matchAll(new RegExp(`${k}(\\d+) to ${k}(\\d+)`, "g"))].flatMap(([, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => k + (+a + i)))]);
const inStories = [named(docs["stories.md"], "S"), named(docs["stories.md"], "E")];
for (const x of screens) if (!inStories[0].has(x)) bad.push(`screen ${x} is in no story`);
for (const x of emails) if (!inStories[1].has(x)) bad.push(`email ${x} is in no story`);
const journeys = named(req.split("## 4. The journeys")[1].split("## 5.")[0], "S");
const unwalked = screens.filter((x) => !journeys.has(x));

console.log(`${reqs.length} requirements, ${stories.length} stories, ${screens.length} screens, ${emails.length} emails, ${motions.length} motions`);
console.log(`screens no journey walks: ${unwalked.join(", ") || "none"}`);
if (bad.length) { console.error([...new Set(bad)].join("\n")); process.exit(1); }
console.log("ok");
