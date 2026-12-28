// R2.3 (#62), MAIL-3: a bounce signed by the email stand-in reaches the creator's admin as a banner and the operator's desk (S20) as a row;
// a forged one does nothing. The stand-in (e2e/fakes.ts) sends it: POST /_bounce { to, url } posts a Resend `email.bounced` event for `to`,
// signed with the RESEND_WEBHOOK_SECRET the app server is also given, to `url`, the app's POST /api/email/events.
// On S20 each list is a <section> under its heading; the row names the page's handle.
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { authAdapter, close } from "../src/db/index.ts";
import { end, makePage, removePage } from "../src/db/testing.ts";
import { cookie, ownerSession } from "./owner.ts";

const fakes = "http://127.0.0.1:3190";
const events = "http://localhost:3100/api/email/events";
const banner = (email: string) => new RegExp(`We can[’']t reach you at ${email.replace(/[.+]/g, "\\$&")}\\. Update it so you don[’']t miss a warning\\.`);

type Creator = { userId: string; token: string; id: number; handle: string; email: string };
const made: Creator[] = [];

async function creator(who: string): Promise<Creator> {
  const github = `8${Date.now() % 1_000_000}${made.length}`;
  const token = await ownerSession(randomUUID(), github);
  const user = await authAdapter().getUserByAccount!({ provider: "github", providerAccountId: github });
  const handle = `bounce${who}${randomUUID().slice(0, 8)}`;
  const id = await makePage({ handle, name: `Bounce ${who}`, bio: "", time_zone: "UTC", user_id: user!.id });
  const c = { userId: user!.id, token, id, handle, email: user!.email };
  made.push(c);
  return c;
}

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  for (const c of made) { await removePage(c.id); await authAdapter().deleteUser!(c.userId); }
  await end();
  await close();
});

test("a signed bounce from the stand-in puts the banner on the creator's admin and a row on the desk", async ({ browser, request }) => {
  const c = await creator("signed");
  const res = await request.post(`${fakes}/_bounce`, { data: { to: c.email, url: events } });
  expect(res.ok()).toBe(true);

  const mine = await browser.newContext();
  await mine.addCookies([cookie(c.token)]);
  const page = await mine.newPage();
  await page.goto("/admin");
  await expect(page.getByText(banner(c.email))).toBeVisible();
  await mine.close();

  const ops = await browser.newContext();
  await ops.addCookies([cookie(await ownerSession())]);
  const desk = await ops.newPage();
  expect((await desk.goto("/ops"))?.status()).toBe(200);
  const list = desk.locator("section").filter({ has: desk.getByRole("heading", { name: "Couldn't email" }) });
  await expect(list.getByText(c.handle)).toBeVisible();
  await ops.close();
});

test("a forged bounce does nothing: no banner, no row", async ({ browser, request }) => {
  const c = await creator("forged");
  const body = JSON.stringify({ type: "email.bounced", created_at: new Date().toISOString(), data: { email_id: randomUUID(), to: [c.email] } });
  const ts = String(Math.floor(Date.now() / 1000));
  const forged = await request.post(events, { data: body, headers: { "content-type": "application/json", "svix-id": `msg_${randomUUID()}`, "svix-timestamp": ts, "svix-signature": "v1,Zm9yZ2VkLXNpZ25hdHVyZQ==" } });
  expect(forged.status()).toBeGreaterThanOrEqual(400);
  const unsigned = await request.post(events, { data: body, headers: { "content-type": "application/json" } });
  expect(unsigned.status()).toBeGreaterThanOrEqual(400);

  const mine = await browser.newContext();
  await mine.addCookies([cookie(c.token)]);
  const page = await mine.newPage();
  expect((await page.goto("/admin"))?.status()).toBe(200);
  await expect(page.getByText(/We can[’']t reach you at/)).toHaveCount(0);
  await mine.close();

  const ops = await browser.newContext();
  await ops.addCookies([cookie(await ownerSession())]);
  const desk = await ops.newPage();
  expect((await desk.goto("/ops"))?.status()).toBe(200);
  await expect(desk.getByText(c.handle)).toHaveCount(0);
  await ops.close();
});
