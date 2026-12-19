// Moves an issue's card on the Porch board and says why on the issue: `node tools/card.mjs 12 "In QA" "QA: R1-12 started"`.
import { execFileSync } from "node:child_process";

const [num, status, note] = process.argv.slice(2);
const statuses = ["To do", "In progress", "In QA", "In review", "Done", "Blocked"];
if (!/^\d+$/.test(num ?? "") || !statuses.includes(status)) {
  console.error(`usage: node tools/card.mjs <issue> <${statuses.join(" | ")}> ["comment"]`);
  process.exit(2);
}
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" });
const owner = "stanleyzhengs0", project = "3";
const id = JSON.parse(gh("project", "view", project, "--owner", owner, "--format", "json")).id;
const field = JSON.parse(gh("project", "field-list", project, "--owner", owner, "--format", "json")).fields.find((f) => f.name === "Status");
const item = JSON.parse(gh("project", "item-list", project, "--owner", owner, "--limit", "500", "--format", "json")).items.find((i) => i.content?.number === +num && i.content?.repository === `${owner}/porch`);
if (!item) throw new Error(`#${num} isn't on the board`);
gh("project", "item-edit", "--id", item.id, "--project-id", id, "--field-id", field.id, "--single-select-option-id", field.options.find((o) => o.name === status).id);
if (note) gh("issue", "comment", num, "-R", `${owner}/porch`, "--body", `**${status}** · ${note}`);
console.log(`#${num} → ${status}`);
