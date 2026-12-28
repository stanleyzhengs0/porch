// R2.1 (#60), SYS-2: the page being changed comes from the session, never from the request.
// Two accounts, A and B, each with a page of their own. B's session, sent A's ids every way a request can carry them,
// to every /admin route (read from src/app/admin, so a route a later story adds is covered with no edit here),
// changes nothing of A's and answers 404 where the id names the page or row. Run on one project: --project=desktop-light.
import { test, expect } from "@playwright/test";
import { readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { authAdapter, close } from "../src/db/index.ts";
import { cookie, ownerSession } from "./owner.ts";

const sql = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });
const tag = randomUUID().slice(0, 8);
type Account = { userId: string; token: string; id: number; handle: string; name: string; links: number[]; labels: string[] };
let a: Account, b: Account;

// A page tied to the user, written as the schema holds it: profiles.handle and handles.name point at each other,
// so the two rows go in one transaction with the constraints deferred.
async function makeAccount(who: string, github: string): Promise<Account> {
  const token = await ownerSession(randomUUID(), github);
  const user = await authAdapter().getUserByAccount!({ provider: "github", providerAccountId: github });
  const handle = `iso${who}${tag}`, name = `Isolation ${who.toUpperCase()} ${tag}`;
  const cols = new Set((await sql`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles'`).map((c) => c.column_name as string));
  const values: Record<string, unknown> = { handle, name, bio: `${name} bio`, time_zone: "UTC", user_id: user!.id };
  if (cols.has("portrait")) values.portrait = "/me.jpg";
  if (cols.has("portrait_alt")) values.portrait_alt = `${name} portrait`;
  const id = await sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    const [{ id }] = await tx`SELECT nextval(pg_get_serial_sequence('profiles', 'id'))::int AS id`;
    await tx`INSERT INTO handles (name, profile_id) VALUES (${handle}, ${id})`;
    await tx`INSERT INTO profiles ${tx({ id, ...values })}`;
    return id as number;
  });
  const labels = [`${name} first link`, `${name} second link`];
  const links = (await sql`INSERT INTO links ${sql(labels.map((label, position) => ({ profile_id: id, platform: "youtube", label, handle: "@" + handle, url: `https://${handle}.test/${position}`, position, visible: true })))} RETURNING id`).map((r) => r.id as number);
  await sql`INSERT INTO hits (profile_id, ts, kind, link_id, source, device) VALUES (${id}, now(), 'click', ${links[0]}, ${handle + ".test"}, 'phone')`;
  return { userId: user!.id, token, id, handle, name, links, labels };
}

// Every row of A's, in every table with a profile_id, the profile itself, and A's login, to the byte.
async function snapshot(p: Account) {
  const owned = (await sql`SELECT DISTINCT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'profile_id' ORDER BY 1`).map((r) => r.table_name as string);
  return JSON.stringify({
    profile: await sql`SELECT x::text FROM profiles x WHERE id = ${p.id}`,
    rows: await Promise.all(owned.map((t) => sql`SELECT string_agg(x::text, E'\n' ORDER BY x::text) FROM ${sql(t)} x WHERE profile_id = ${p.id}`)),
    user: await sql`SELECT x::text FROM users x WHERE id = ${p.userId}`,
    sessions: await sql`SELECT x::text FROM sessions x WHERE user_id = ${p.userId} ORDER BY 1`,
  });
}

// Every /admin page and route handler, as a URL pattern: [segment] stays a placeholder to fill with A's ids.
const adminDir = join(import.meta.dirname, "../src/app/admin");
const routes = (readdirSync(adminDir, { recursive: true }) as string[])
  .filter((f) => /(^|[\\/])(page\.tsx|route\.ts)$/.test(f))
  .map((f) => ["/admin", ...f.split(sep).slice(0, -1).filter((s) => !/^\(.*\)$/.test(s))].join("/"));

const fill = (route: string, them: Account) =>
  route.replace(/\[+\.*([^\]]+)\]+/g, (_, seg: string) => /handle|name/i.test(seg) ? them.handle : /link/i.test(seg) ? String(them.links[0]) : String(them.id));
const theirIds = (them: Account) => Object.fromEntries(Object.entries({ profile: them.id, profileId: them.id, profile_id: them.id, id: them.id, handle: them.handle, link: them.links[0], linkId: them.links[0], link_id: them.links[0], user: them.userId, userId: them.userId }).map(([k, v]) => [k, String(v)]));

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const n = Date.now() % 1_000_000;
  a = await makeAccount("a", `9${n}1`);
  b = await makeAccount("b", `9${n}2`);
});
test.afterAll(async () => {
  for (const p of [a, b].filter(Boolean)) {
    await sql`DELETE FROM hits WHERE profile_id = ${p.id}`;
    await sql`DELETE FROM links WHERE profile_id = ${p.id}`;
    await sql.begin(async (tx) => {
      await tx`SET CONSTRAINTS ALL DEFERRED`;
      await tx`DELETE FROM profiles WHERE id = ${p.id}`;
      await tx`DELETE FROM handles WHERE profile_id = ${p.id}`;
    });
    await authAdapter().deleteUser!(p.userId);
  }
  await sql.end();
  await close();
});

test("there are /admin routes to check", () => {
  expect(routes).toContain("/admin/stats");
});

test("B's session on /admin/stats shows B's page, not the owner's or A's", async ({ context, page }) => {
  await context.addCookies([cookie(b.token)]);
  const res = await page.goto("/admin/stats");
  expect(res?.status()).toBe(200);
  expect(page.url()).toContain("/admin/stats");
  await expect(page.getByText(b.labels[0])).toBeVisible();
  await expect(page.getByText(a.labels[0])).toHaveCount(0);
});

for (const route of routes)
  test(`${route}: B's session sent A's ids changes nothing of A's and answers 404`, async ({ context, page, request }) => {
    await context.addCookies([cookie(b.token)]);
    const was = await snapshot(a);
    const dynamic = route.includes("[");
    const target = fill(route, a) + "?" + new URLSearchParams(theirIds(a)).toString();
    const headers = { cookie: `authjs.session-token=${b.token}` };

    const res = await page.goto(target);
    const body = await page.content();
    for (const secret of [a.name, a.handle, ...a.labels]) expect(body, `${target} shows A's ${secret}`).not.toContain(secret);
    if (dynamic) expect(res?.status(), `${target} with A's id`).toBe(404);
    else expect([200, 404], target).toContain(res?.status());

    // every write a request can make: a form post, a JSON body, the other verbs, all naming A's rows
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const form = await request.fetch(target, { method, headers, form: theirIds(a), maxRedirects: 0 });
      const json = await request.fetch(target, { method, headers, data: { ...theirIds(a), label: "Taken", position: -1, visible: false }, maxRedirects: 0 });
      for (const r of [form, json]) {
        expect(await r.text(), `${method} ${target} shows A's rows`).not.toContain(a.labels[0]);
        if (dynamic) expect([404, 405], `${method} ${target}`).toContain(r.status());
      }
    }
    expect(await snapshot(a), `${route} changed A's rows`).toBe(was);
  });

test("B's own admin forms, their ids swapped for A's, change nothing of A's", async ({ context, page }) => {
  await context.addCookies([cookie(b.token)]);
  const was = await snapshot(a);
  const submit = 'button[type="submit"], button:not([type])';
  for (const route of routes.filter((r) => !r.includes("["))) {
    await page.goto(route);
    const forms = await page.locator("form").count();
    for (let i = 0; i < forms; i++) {
      await page.goto(route);
      const form = page.locator("form").nth(i);
      if ((await form.locator(submit).count()) === 0) continue;
      if (/sign out/i.test(await form.innerText())) continue; // ends B's own session
      await form.evaluate((f, ids) => {
        for (const input of Array.from(f.querySelectorAll("input"))) {
          if (/link/i.test(input.name)) input.value = ids.link;
          else if (/handle/i.test(input.name)) input.value = ids.handle;
          else if (/(^|_)id$|profile/i.test(input.name)) input.value = ids.profile;
        }
      }, { link: String(a.links[0]), handle: a.handle, profile: String(a.id) });
      const answer = page.waitForResponse((r) => r.request().method() === "POST", { timeout: 10_000 }).catch(() => null);
      await form.locator(submit).first().click();
      await answer;
    }
  }
  expect(await snapshot(a), "a form with A's ids changed A's rows").toBe(was);
});
