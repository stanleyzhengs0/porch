// R2.10 (#69), PAGE-4: a link renders only if its address passes URL-1, whatever the database holds.
// The rows are written straight to the database, past any check on saving. Run on one project: --project=desktop-light.
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { end, insertLinks, makePage, removePage } from "../src/db/testing.ts";

const made: number[] = [];
test.beforeEach(() => test.skip(test.info().project.name !== "desktop-light", "one project: nothing here depends on the size or the colours"));
test.afterAll(async () => {
  for (const id of made) await removePage(id);
  await end();
});

async function pageWith(links: [label: string, url: string][]) {
  const handle = `addr${randomUUID().slice(0, 8)}`;
  const id = await makePage({ handle, name: "Maya Clay", bio: "Pots.", time_zone: "UTC" });
  made.push(id);
  await insertLinks(links.map(([label, url], position) => ({ profile_id: id, platform: "youtube", label, handle: "", url, position, visible: true })));
  return `/${handle}`;
}

const bad: [label: string, url: string][] = [
  ["Bad script", "javascript:alert('stored-script')"],
  ["Bad disguise", "JaVa\tscript:alert('stored-script')"],
  ["Bad data", "data:text/html,stored-script"],
  ["Bad private", "http://127.0.0.1:1/stored-script"],
  ["Bad password", "https://maya:stored-script@example.com/"],
];

test("PAGE-4: a javascript: address written straight to the database isn't on the page, and the links around it are", async ({ page }) => {
  const at = await pageWith([["Good first", "https://elsewhere.test/first"], ...bad, ["Good last", "mailto:maya@elsewhere.test"]]);
  const res = await page.goto(at);
  expect(res?.status()).toBe(200);
  const sent = await res!.text(); // the HTML as sent, with the data React reads
  for (const [label] of bad) expect(sent, `${label} was sent`).not.toContain(label);
  expect(sent).not.toContain("stored-script");
  await expect(page.locator('a[href^="javascript:" i]')).toHaveCount(0);
  expect(await page.locator("a[data-link]").evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(["https://elsewhere.test/first", "mailto:maya@elsewhere.test"]);
});

test("PAGE-4: a page whose only link is a javascript: address is a page with no links", async ({ page }) => {
  expect((await page.goto(await pageWith([bad[0]])))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Maya Clay");
  await expect(page.locator("main ul")).toHaveCount(0); // S2 with no links: no empty list
});
