// #18: rows changed through src/db/ show on the next load; hidden links and other profiles' links are refused.
// Runs in the "edit" project only: its own server (baseURL) and database, so no other test sees these changes.
import { test, expect } from "@playwright/test";
import { close, firstProfileId, readHits, readLinks, updateLink } from "../src/db/index.ts";
import { ownerSession, shared, signedIn } from "./owner.ts";

process.env.DATABASE_URL = process.env.PORCH_E2E_EDIT_URL; // set before the first query opens the client
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
test.use({ userAgent: mac, ...signedIn });
test.describe.configure({ mode: "serial" });
test.beforeAll(() => ownerSession(shared)); // this project's own database
test.afterAll(close);

const shown = (page: import("@playwright/test").Page) => page.getByRole("list").getByRole("link");

test("a renamed link moved to the top shows on the next load, no rebuild", async ({ page }) => {
  const id = (await firstProfileId())!;
  const [, , ig] = await readLinks(id);
  await page.goto("/");
  await expect(shown(page).first()).toContainText("YouTube");
  await updateLink(id, ig.id, { label: "Insta, renamed", position: -1 });
  try {
    await page.reload();
    await expect(shown(page).first()).toHaveAccessibleName(`Insta, renamed, ${ig.handle}, ${ig.line}`);
    await expect(shown(page)).toHaveCount(3);
  } finally {
    await updateLink(id, ig.id, { label: ig.label, position: 2 });
  }
  await page.reload();
  await expect(shown(page).first()).toContainText("YouTube");
});

test("a hidden link isn't on the page, its click is refused, and stats still lists it in position order", async ({ page }) => {
  const id = (await firstProfileId())!;
  const [, tt] = await readLinks(id);
  await updateLink(id, tt.id, { visible: false });
  try {
    await page.goto("/");
    await expect(shown(page)).toHaveCount(2);
    await expect(page.getByRole("link", { name: /TikTok/ })).toHaveCount(0);
    expect((await page.request.post("/api/hit", { data: { kind: "click", link: String(tt.id) } })).status()).toBe(400);
    await page.goto("/admin/stats");
    await expect(page.getByRole("region", { name: "Links" }).getByRole("listitem").locator(".what b")).toHaveText(["YouTube", "TikTok", "Instagram"]);
  } finally {
    await updateLink(id, tt.id, { visible: true });
  }
});

test("a click is named by its link id; another profile's link id is refused and nothing is stored", async ({ page }) => {
  const id = (await firstProfileId())!;
  const [yt] = await readLinks(id);
  const theirs = (await readLinks(id + 1))[0]; // fresh.ts's edit state seeds a second profile right after the first
  expect(theirs).toBeTruthy();
  const since = Date.now() - 1000;
  expect((await page.request.post("/api/hit", { data: { kind: "click", link: String(theirs.id) } })).status()).toBe(400);
  expect((await page.request.post("/api/hit", { data: { kind: "click", link: "youtube" } })).status()).toBe(400); // the old name
  expect((await page.request.post("/api/hit", { data: { kind: "click", link: String(yt.id) } })).status()).toBe(204);
  expect((await readHits(id, since)).filter((h) => h.kind === "click").map((h) => h.link)).toEqual([String(yt.id)]);
  expect(await readHits(id + 1, since)).toEqual([]);
  await page.goto("/");
  await expect(shown(page).first()).toHaveAttribute("data-link", String(yt.id));
});
