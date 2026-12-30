// BRAND-1: a new name and address in src/lib/brand.ts, and nothing else changed, reach the emails in the stand-in's inbox.
// (That no screen writes them itself is brand.test.ts's; that the login screen and icon read them is e2e/brand.spec.ts's.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { brand } from "./brand.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("renaming the product in brand.ts alone renames the sender of its emails", async () => {
  const copy = mkdtempSync(join(tmpdir(), "brand-rename-"));
  const port = 20_000 + (process.pid % 20_000), inbox = `http://127.0.0.1:${port}`;
  for (const p of ["src", "e2e/fakes.ts", "package.json"]) cpSync(join(root, p), join(copy, p), { recursive: true });
  symlinkSync(join(root, "node_modules"), join(copy, "node_modules"));
  const file = join(copy, "src/lib/brand.ts");
  writeFileSync(file, readFileSync(file, "utf8").replace(`"${brand.name}"`, '"Renamed"').replace(`"${brand.address}"`, '"renamed.test"'));
  const fakes = spawn(process.execPath, ["e2e/fakes.ts", String(port)], { cwd: copy, stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((up, down) => { fakes.stdout.once("data", up); fakes.once("exit", () => down(new Error("the stand-in did not start"))); });
    const send = `const { sendEmail } = await import("./src/lib/mail.ts"); await sendEmail({ to: "maya@example.test", kind: "signin", subject: "s", text: "t" });`;
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", send], { cwd: copy, env: { ...process.env, PORCH_FAKES: inbox }, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const sent = JSON.stringify(await (await fetch(`${inbox}/_sent?path=/emails`)).json());
    assert.ok(sent.includes("Renamed <hello@renamed.test>"), sent);
    assert.ok(!sent.includes(brand.name) && !sent.includes(brand.address), sent);
  } finally {
    fakes.kill();
    rmSync(copy, { recursive: true, force: true });
  }
});
