// Renders tracker/board.json and the run log's last lines into tracker/board.html. `npm run board` builds and opens it.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const here = new URL(".", import.meta.url);
const board = JSON.parse(readFileSync(new URL("board.json", here), "utf8"));
const log = readFileSync(new URL("../docs/run-log.md", here), "utf8").split("\n").filter((l) => /^\d{4}-/.test(l)).slice(-8).reverse();

// The agents write board.json by hand: a typo'd status or epic would silently drop a card.
const epicIds = new Set(board.epics.map((e) => e.id));
for (const s of board.stories) {
  assert.ok(board.statuses.includes(s.status), `${s.id}: unknown status "${s.status}"`);
  assert.ok(epicIds.has(s.epic), `${s.id}: unknown epic "${s.epic}"`);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const epicTitle = Object.fromEntries(board.epics.map((e) => [e.id, e.title]));

const epics = board.epics.map((e) => {
  const mine = board.stories.filter((s) => s.epic === e.id);
  const done = mine.filter((s) => s.status === "Done").length;
  return `<li><div class="eh"><b>${esc(e.title)}</b><span>${done}/${mine.length}</span></div><p>${esc(e.goal)}</p><span class="bar"><i style="width:${(done / mine.length) * 100}%"></i></span></li>`;
}).join("");

const card = (s) => {
  const sub = s.subtasks.length ? `<span>${s.subtasks.filter((t) => t.done).length}/${s.subtasks.length} subtasks</span>` : "";
  const wait = s.blocked ? `<p class="wait">Waiting on you: ${esc(s.blocked)}</p>` : "";
  return `<li class="card${s.blocked ? " blocked" : ""}"><div class="ch"><b>${esc(s.id)}</b><span>${esc(epicTitle[s.epic])}</span></div><p class="t">${esc(s.title)}</p>${sub}${wait}</li>`;
};
const columns = board.statuses.map((st) => {
  const cards = board.stories.filter((s) => s.status === st);
  return `<section><h2>${esc(st)} <span>${cards.length}</span></h2><ul>${cards.map(card).join("") || '<li class="empty">Nothing here</li>'}</ul></section>`;
}).join("");

const activity = log.map((l) => {
  const [when, item, step, ...rest] = l.split(" · ");
  return `<li><span class="when">${esc(when.slice(5))}</span><b>${esc(item)} · ${esc(step)}</b><span>${esc(rest.join(" · "))}</span></li>`;
}).join("");

const done = board.stories.filter((s) => s.status === "Done").length;
writeFileSync(new URL("board.html", here), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>Porch board</title>
<style>
:root{--paper:#f3f3f2;--raised:#fff;--ink:#161616;--soft:#5c5c5a;--track:#dcdcd8;--dot:#2a4fd6;--wait:#c8301f}
@media (prefers-color-scheme:dark){:root{--paper:#121212;--raised:#1e1e1d;--ink:#f3f3f2;--soft:#a3a3a0;--track:#3a3a38;--dot:#5b7cff;--wait:#ff5a45}}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:400 15px/1.5 system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:1280px;margin:0 auto;padding:36px 24px 64px}header{display:flex;align-items:baseline;gap:16px}h1{margin:0;font-size:30px;letter-spacing:-.025em}header p{margin:0;color:var(--soft)}
h2{margin:0 0 12px;font-size:15px;font-weight:600}h2 span{color:var(--soft);font-weight:400}
ul{list-style:none;margin:0;padding:0}p{margin:0}
.epics{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:28px}
.epics li{background:var(--raised);border-radius:20px;padding:16px 18px;display:grid;gap:8px;align-content:start}
.eh{display:flex;justify-content:space-between}.eh span,.epics p{color:var(--soft);font-size:14px}
.bar{height:6px;border-radius:999px;background:var(--track);overflow:hidden;margin-top:auto}.bar i{display:block;height:100%;background:var(--dot);border-radius:999px}
.cols{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-top:40px}
.cols ul{display:grid;gap:8px}.card{background:var(--raised);border-radius:16px;padding:12px 14px;display:grid;gap:4px}
.ch{display:flex;justify-content:space-between;font-size:13px}.ch span{color:var(--soft)}.t{font-weight:500}.card>span{color:var(--soft);font-size:13px}
.wait{color:var(--wait);font-size:13px}.blocked{box-shadow:inset 3px 0 0 var(--wait)}.empty{color:var(--soft);font-size:14px;padding:12px 2px}
.act{margin-top:48px}.act li{display:grid;grid-template-columns:96px 150px 1fr;gap:12px;padding:8px 0;font-size:14px}.act .when,.act li>span:last-child{color:var(--soft)}
@media (max-width:900px){.cols{grid-template-columns:1fr}.act li{grid-template-columns:1fr}}
</style></head><body><main>
<header><h1>Porch board</h1><p>${done} of ${board.stories.length} stories done · built ${new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p></header>
<ul class="epics" aria-label="Epics">${epics}</ul>
<div class="cols">${columns}</div>
<section class="act"><h2>Recent activity</h2><ul>${activity}</ul></section>
</main></body></html>`);

console.log(`board: ${done}/${board.stories.length} done → tracker/board.html`);
if (process.argv.includes("--open")) execFileSync("open", [new URL("board.html", here).pathname]);
