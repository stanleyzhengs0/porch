# Porch — spec

Porch is Stanley's own link-in-bio page: the one link in every social bio, opening a page with his other
places. Modelled on Linktree's free page and its paid features, for one owner only. This file is the
product requirement the AI team builds against: the decisions, the shipped stories, and each release's acceptance criteria.

## Decisions

| Decision | Choice |
|---|---|
| Who | One owner (Stanley) in R1: no sign-up yet, but the data model is SaaS-shaped ([`docs/plan.md`](docs/plan.md) §3). When R2 opens sign-up, `/` becomes the product's home and the owner's page is `/<handle>`: his bios must point to `/<handle>` before then. His handle is `stanleyzheng` (the owner's, 2026-12-22), served from R1 (#52). |
| Look | The web portfolio's (`~/Desktop/web_portfolio`): paper ground, Geist, the Polaroid, and "About me" with its hand-drawn arrow. Settled by the owner on 2026-12-21 (#38). The mock in `mocks/` shows it and is the reference QA checks against. |
| Stack | Next.js 16, React 19, TypeScript, plain CSS, as the portfolio. |
| Runs | R1's built stories are merged (2026-12-21): the owner's page and stats from Postgres, sign-in with GitHub, share with its copy fallback, ready to deploy (#22), `/qr` (#13), a steady Lighthouse gate (#47). Vercel, Neon in production and the domain wait on the owner (#23, #24). |
| Storage and login | Postgres (local and CI; Neon in production, linked in `neon.ts`); owner login with GitHub, his account only (#21). |
| Not planned | Commerce, tips, payments, affiliate shop, multiple admins, billing. |
| Releases (2026-12-19) | [`docs/plan.md`](docs/plan.md) holds the releases and the architecture; it replaces the local-only build. R1 goes live with real services: Neon, Auth.js with GitHub (one owner), Vercel, the product domain. |
| Where the spec is silent | Do what Linktree does, and say so in the commit. Don't ask the owner. |
| Design | New screens stay in the portfolio's family (the mock's tokens, pills and circles); the QA agent grades them; the owner reviews the finished app once, at the end. |
| SEO gate | Lighthouse SEO ≥ 95 applies to public pages only; private ones (/admin/…: stats, the editor) are noindex on purpose. |
| Copy | The bio and all three handles are the owner's, settled on 2026-12-21 (#38). |

## Day one: the page (P-1)

What a visitor sees, on a phone first (nearly every visit comes from an in-app browser):

1. **The Polaroid**: his portrait in the portfolio's frame, with an empty bottom strip. "About me" and its arrow, in the portfolio's
   hand lettering, sit in that strip on a phone and beside the Polaroid from 700 px; decoration, not a link, until the portfolio has an address.
2. **Name and one line**: "Stanley Zheng" and a short bio.
3. **Three links**, one row each, the whole row tappable (≥ 56pt tall): YouTube, TikTok, Instagram, each with
   its mark, name and handle. They open the platform (new tab on desktop).
4. **Share**: a button that opens the system share sheet (Web Share API), else copies the link and says
   "Link copied"; where the browser refuses the clipboard, has none, doesn't answer in 1.5 s, or
   refuses the share sheet (#41), it shows the page's address in a read-only field, focused and selected, under "Copy this
   link" (Esc goes back to the button; a tap outside it closes it).

Acceptance:
- Content from the database, seeded once from `src/config/porch.ts` (`links`, `name`, `bio`, `portrait`, `timeZone`); adding a link is one row.
- Follows the system's light or dark mode.
- 390, 768 and 1440 px wide with no overflow; the links above the fold on a 390×844 phone.
- Real links and buttons, visible focus, alt text, every row labelled for VoiceOver; Lighthouse ≥ 95 in all four.
- Title, description and an Open Graph / Twitter card image so the link previews well when pasted.
- Motion: one entrance (Polaroid, then the rows staggered, then "About me", its arrow drawing itself in); nothing under `prefers-reduced-motion`.

Stubbed for now: the public URL.

## Backlog (after day one, in order)

| ID | Item | Linktree's version | Done when |
|---|---|---|---|
| P-2 | Analytics | Views, clicks per link, CTR, referrers, location, device (Pro) | Each view and link click is counted without cookies or third parties; a private `/stats` page shows the last 7/30 days per link and by referrer and device. |
| P-3 | Editor | The admin: add, reorder, edit, hide links; profile and bio | Behind the owner password (GitHub login at deploy): edit everything in the config live, drag to reorder, preview beside it. Moves content from the file to the database. |
| P-4 | Themes | Backgrounds, fonts, button styles, colours | A few presets in the portfolio's family plus accent colour; picked in the editor, previewed live. |
| P-5 | Scheduled and toggled links | Schedule a link to appear and expire; on/off switch | Each link has on/off and optional start/end time; the page respects them in his time zone. |
| P-6 | QR code | Download a QR of your Linktree | The editor offers a PNG and SVG QR of the page's URL. |
| P-7 | Email signup | Collect emails, export (Pro) | An optional sign-up row on the page; addresses stored, exported as CSV; double opt-in. |
| P-8 | Embeds | Latest YouTube video, TikTok, Spotify | An optional featured card: his latest YouTube video, fetched from the channel's feed. |
| P-9 | Deploy-ready | Use your own domain (Pro) | Locally: Neon and GitHub login behind the same seams as the stand-ins (switched by env), the Vercel config, and `docs/deploy.md`, a step-by-step guide the owner follows in one sitting. Going live is a later session with the owner. |

## Done, for every item

1. Unit tests for the logic (TDD where it's non-trivial).
2. Playwright end to end at 390, 768 and 1440 px, light and dark.
3. Lighthouse ≥ 95 (performance, accessibility, best practices; SEO on public pages) and an axe pass (`npm run gates`).
4. The QA agent's screenshots graded against this spec and the mock.
5. ponytail review and code review clean; the owner approves anything that reaches production.

## R1 acceptance

R1 "Go live" (epic #1, [`docs/plan.md`](docs/plan.md) §2–§3). The page (#7) and analytics (#8) shipped locally; these stories
make them SaaS-shaped and put them on the internet. Stories 1–6, 9 and 10 are built and tested on the Mac and in CI; 7 and 8 need the
owner's accounts and are labelled `blocked-on-owner`.

**How each criterion is proved:** *unit* (`npm test`), *Playwright* (`npm run e2e`, all six projects unless it says one),
*CI* (the `gates` workflow), *screenshot* (saved to `e2e/shots/`, graded by QA against `mocks/a/index.html`), *owner check*
(the owner does it on a real phone or account and says so on the issue). `<project>` means each of the six Playwright
projects (phone, tablet, desktop × light, dark).

**Linktree, as read for R1:**
- Its private pages live under the admin: Insights is at `linktr.ee/admin/analytics` ([Understanding your Insights](https://linktr.ee/help/articles/5434178-understanding-your-insights)), Account management at `linktr.ee/admin/account` ([Add an admin](https://linktr.ee/help/articles/8609951-add-admin-linktree)). Porch's go under `/admin/…`.
- Its login page offers "Continue with Google" and "Continue with Apple", and a social sign-in works only for the account it belongs to ([I can't log in](https://linktr.ee/help/en/articles/6608177-i-can-t-log-in-to-my-account-what-should-i-do)). Porch's is one "Continue with GitHub" button, and any other GitHub account is refused.
- A username is unique ("If the username is already taken, choose another one") and is the page's address ([Change your username](https://linktr.ee/help/en/articles/5434119-change-your-linktree-username)); that page names no reserved words, so the reserved list is the plan's.
- Every page lives on Linktree's own domain and users can't bring their own ([Custom domain](https://linktr.ee/help/en/articles/6571689-can-i-change-the-linktree-url-to-a-custom-domain)). Porch's product domain plays linktr.ee's part; per-user domains stay out (plan §3, "Not now").

### 1. Postgres in the gates

Order 1 · Size M · #17. Drizzle, the first migration, `src/db/`, and CI on a real Postgres; hits move off SQLite.

1. `drizzle/` holds the migrations Drizzle generated, and the first creates `profiles` (handle, name, bio, portrait, portrait alt, signature, time zone, theme), `links` (profile, platform, label, handle, line, url, position, visible) and `hits` (profile, ts, kind, link, source, device). Every table but `profiles` has a non-null `profile_id` that references `profiles`; `profiles.handle` is unique, compared lowercase. (`signature` and `line` are dropped by migration 0002, #38.) *(unit: a test reads the migrated database's columns and constraints)*
2. `npm run db:migrate` applied to an empty database creates every table and exits 0; run a second time it changes nothing and exits 0. *(CI: a step against the fresh service container, before the gates)*
3. The schema and the migrations agree: `drizzle-kit generate` after a clean checkout produces no new migration. *(CI step that fails on a new file)*
4. `npm run db:seed` makes the first profile and its three links from today's `src/config/porch.ts` values (handle `stanleyzheng`, the owner's since #52; `stanley` was chosen before), and running it again leaves exactly one profile and three links. *(unit)*
5. A view or click from the beacon is stored in Postgres under the first profile; `/stats` still shows it (the existing `stats.spec.ts` tests pass unchanged). *(Playwright)*
6. `src/lib/store.ts`, `node:sqlite`, `PORCH_DB` and the `data/` database are gone; the local hits are not imported, since nothing but tests ever wrote them (chosen). *(unit: a test that greps `src/` and `e2e/` for `node:sqlite` and `PORCH_DB`)*
7. Every read and write goes through a function in `src/db/` whose first argument is the profile (its id); no file outside `src/db/` imports `drizzle-orm`, the driver or the client. *(unit: a test that scans `src/` imports)*
8. One driver for every environment, the one that talks to both a local Postgres and Neon's pooled URL (chosen: `postgres` or `pg`, the builder's pick, said in the pull request).
9. The gates run against `DATABASE_URL`: on the Mac a local Postgres (Homebrew `postgresql@17` (chosen), steps in `CLAUDE.md`), in CI a `postgres:17` service container. Playwright and Lighthouse each start on a database the gate recreates and migrates first, so no run sees an earlier run's hits. *(CI green; a second local `npm run gates` in a row is green)*
10. Error: if Postgres is unreachable, `POST /api/hit` answers 503 and the public page still renders and loads with no console error (other than Chrome's own "Failed to load resource" line for that 503). *(Playwright, one project, against a second server whose `DATABASE_URL` points at a closed port)*

### 2. The page from the database

Order 2 · Size M · #18. The config becomes the first profile's rows; the page, the share card and stats read them.

1. `/` shows the first profile (handle `stanleyzheng`, #52) from the database: name, bio, portrait and its alt, and its visible links in `position` order, each with its mark, label, handle and VoiceOver label `<label>, <handle>`. *(Playwright)*
2. Changing a row changes the page on the next load with no rebuild: a test renames a link's label and moves it to the top through `src/db/`, reloads, sees both, then restores them. *(Playwright, one project)*
3. A link with `visible = false` isn't on the page, and the beacon's click for it is refused with 400. *(Playwright, one project)*
4. The title, description and the Open Graph and Twitter card images use the profile's name and bio from the database. *(Playwright: reads the meta tags and fetches `/opengraph-image` as a PNG)*
5. `src/config/porch.ts` survives only as the seed's input; no page, route or component imports it. *(unit: an import scan)*
6. `/api/hit` accepts a click only for a visible link of the page's profile, named by its link id; a link id of another profile is refused with 400 and nothing is stored. *(unit for the parser; Playwright for the 400)*
7. `/stats` lists the profile's links from the database, hidden ones included (chosen: their clicks stay counted), in `position` order. *(Playwright)*
8. `next build` needs no database: the page renders per request (chosen). *(CI: the build step has no `DATABASE_URL`)*
9. Empty: a profile with no visible links shows the Polaroid, name and bio, and no list and no empty box. *(Playwright, against a second server on its own database; screenshot `e2e/shots/empty-phone-light.png`, `empty-phone-dark.png`)*
10. Missing profile: with the database migrated but not seeded, `/` answers 404 with the page's not-found screen, not a crash (chosen). *(Playwright on the second server's empty database)*
11. Error: with Postgres unreachable, `/` answers 500 with a short "Something went wrong. Try again in a minute." screen in the portfolio's look, no stack trace or database text in the HTML. *(Playwright on the closed-port server; screenshots `e2e/shots/error-phone-light.png`, `error-phone-dark.png`)*
12. Long text: a 60-character bio and a 40-character handle wrap inside the column at 390 px with no overflow. *(Playwright, phone projects, on the second server's seeded long-text profile; screenshot `e2e/shots/long-phone-light.png`)*
13. Lighthouse stays ≥ 95 in every category on `/`, mobile and desktop, now that it reads Postgres. *(CI: `npm run lighthouse`)*
14. The existing screenshots `e2e/shots/<project>.png` look the same as before this story (same rows, order, words). *(screenshot)*

### 3. The isolation test

Order 3 · Size M · #19. Two profiles, and neither can reach the other's data through any `src/db/` function.

1. `src/db/isolation.test.ts` makes profiles A and B, each with links and hits, on its own throwaway database. *(unit)*
2. For every exported function in `src/db/` (read as `src/db/index.ts`, imported as `@/db`: app code in `src/` outside `src/db/` imports no other `src/db/` file, which `db.test.ts` enforces; `seed.ts` and `fresh.ts` are tooling for the seed and the tests), the test calls it with A and proves it returns or counts none of B's rows, and that any write it makes with A leaves B's rows byte-for-byte unchanged (read back through B). *(unit)*
3. Passing A's profile with one of B's link ids (a click, an edit, a reorder) is refused or does nothing; B's rows are unchanged. *(unit)*
4. A new exported `src/db/` function with no isolation case fails the test, naming the function (the test compares the module's exports with its list of cases). *(unit: the builder shows it failing once with a stub export, in the pull request)*
5. The stats summary for A, with B's hits in the same table, equals the summary for A alone. *(unit)*
6. The isolation test is part of `npm test`, so `npm run gates` and CI run it. *(CI)*

### 4. /admin/stats and the reserved names

Order 4 · Size S · #20. Private pages move under `/admin`, as Linktree's do; handles can never take a route's name.

1. Stats is at `/admin/stats`, with the same content, the 7 and 30 day links pointing at `/admin/stats?days=…`, and still behind the owner gate (the Basic-auth password until story 5). *(Playwright: `stats.spec.ts` moved to the new path)*
2. `/stats` answers 404 (chosen: it was never deployed, so no shared link breaks, and `stats` stays reserved). *(Playwright)*
3. Every page under `/admin` is `noindex` and stays out of the Lighthouse SEO score; `tools/lighthouse.mjs` lists `/admin/stats` (private) and no longer `/stats`. *(Playwright reads the robots meta; CI runs Lighthouse)*
4. `src/lib/reserved.ts` holds the reserved names: admin, api, login, logout, signup, signin, stats, settings, help, about, pricing, terms, privacy, account, dashboard, www, static, assets, and every top-level route in `src/app` (chosen: the plan's list plus the common ones). *(unit)*
5. A test walks `src/app`'s top-level folders and files (`_next`, `favicon.ico`, `opengraph-image`, `icon` included) and fails, naming it, if one isn't reserved. *(unit)*
6. `isReserved()` ignores case and surrounding dots and dashes: `Admin`, `ADMIN`, `admin.` are reserved. *(unit)*
7. The seed and the `src/db/` function that makes a profile refuse a reserved handle with an error naming it, and write nothing. *(unit)*
8. Screenshots `e2e/shots/admin-stats-<project>.png` and `admin-stats-<project>-30.png` replace the `stats-*` ones. *(screenshot)*

### 5. Owner sign-in with GitHub

Order 5 · Size L · #21. Auth.js with GitHub replaces the password; exactly one GitHub account gets in.

1. Signed out, `/admin/stats` (and any `/admin/…` path) redirects to `/login?next=/admin/stats`; the page itself checks the session again, so another route to it still fails closed. *(Playwright)*
2. `/login` is a page in the portfolio's look with the title "Sign in" and one button, "Continue with GitHub" (Linktree's wording for its own providers); it's `noindex`. *(Playwright; screenshots `e2e/shots/login-<project>.png`)*
3. Only the GitHub account whose numeric id equals `OWNER_GITHUB_ID` gets a session; the check uses the id GitHub returns, never the login name or email, which can change (chosen). *(unit: the sign-in callback with the owner's id, another id, a missing id, and `OWNER_GITHUB_ID` unset)*
4. Wrong account: any other GitHub account lands back on `/login` with "That GitHub account can't sign in here." and gets no session cookie, and no `users`, `accounts` or `sessions` row is written. *(unit for the rows; Playwright for the message at `/login?error=AccessDenied`; screenshots `e2e/shots/login-denied-phone-light.png`, `login-denied-phone-dark.png`)*
5. Cancelled or failed: declining on GitHub, or any other Auth.js error, lands on `/login` with "Sign-in didn't finish. Try again." *(Playwright at `/login?error=OAuthCallbackError` and an unknown code)*
6. `OWNER_GITHUB_ID` unset: nobody gets in (the callback refuses everyone). *(unit)*
7. Signed in as the owner, `/admin/stats` shows the stats and a "Sign out" button; signing out deletes the session row and `/admin/stats` redirects to `/login` again. *(Playwright: the test writes an owner session row through a test helper and sets its cookie, since CI can't reach GitHub; screenshot `e2e/shots/admin-stats-signed-in-phone-light.png`)*
8. After sign-in the owner lands on the `next` path when it's under `/admin`, else on `/admin/stats`; a `next` of another host or `//evil.example` is ignored. *(unit)*
9. Sessions are database sessions (`users`, `accounts`, `sessions` from the Auth.js Drizzle adapter, in a migration). The session cookie is `HttpOnly`, `SameSite=Lax` and `Secure` outside localhost. *(unit: the round trip's `Set-Cookie` on `http://localhost` and on `https`, in `src/db/auth.test.ts`; changed from Playwright in #21, since only GitHub's callback sets that cookie and CI can't reach GitHub)*
10. Visitors still get no cookie: the public page and the beacon set none, and no request leaves for a third party. *(Playwright: `stats.spec.ts`'s test, as a bot and, since #35, as Chrome and Safari on a Mac, whose hits the beacon stores)*
11. The Basic-auth code is gone: `src/lib/owner.ts`, `PORCH_STATS_PASSWORD` and the `WWW-Authenticate` answer appear nowhere in `src/`, `e2e/`, `tools/` or CI. *(unit: grep)*
12. Lighthouse ≥ 95 on `/login` (private, no SEO) and on `/admin/stats` signed in. *(CI: `tools/lighthouse.mjs` lists both and sends the seeded session's cookie)*
13. The owner signs in on localhost with the development OAuth app and lands on `/admin/stats`. *(owner check, done in story 7 once the app exists)*

### 6. Ready to deploy

Order 6 · Size M · #22. The env check at startup, `/api/health`, the Vercel config and the runbook the owner follows.

1. `.env.example` lists every variable with a one-line comment and no values: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `OWNER_GITHUB_ID`, `PORCH_URL`. *(unit: the list matches what the env check reads)*
2. The env check is a pure function over `process.env`, run when the server starts: it names each missing or malformed variable (`DATABASE_URL` not a `postgres://` or `postgresql://` URL, `OWNER_GITHUB_ID` not digits, `AUTH_SECRET` under 32 characters, `PORCH_URL` not an `https://` URL in production), and never prints a value. *(unit)*
3. Missing env var: `next start` with `AUTH_SECRET` removed exits non-zero within 10 s, printing `Missing or invalid env: AUTH_SECRET` and no secret's value. *(unit or a CI step that spawns the server)*
4. The check runs at server start, not during `next build`, so a build with no env succeeds (chosen). *(CI: the build step)*
5. `GET /api/health` answers 200 `{"ok":true,"db":"up","commit":"<sha or dev>"}` when a `select 1` succeeds within 2 s, and 503 `{"ok":false,"db":"down",…}` otherwise; `Cache-Control: no-store`; no env, host or error text in the body; no cookie. *(Playwright on the normal server and the closed-port server)*
6. `/api/health` is public, `api` is reserved, and it's not in the Lighthouse list (it's not a page).
7. The Vercel config runs the migrations before the build (`npm run db:migrate && next build` (chosen), in `vercel.json` or the build script), so a deploy whose migration fails is never served. *(CI: the build command runs against the service container)*
8. `docs/deploy.md`, the runbook, gives in order: Vercel import, connecting Vercel to the Neon project `gentle-math-75007294` (Vercel's Neon integration, or `DATABASE_URL` per environment from `neon connection-string`), the two GitHub OAuth apps and their callback URLs, every env var per environment (Development, Preview, Production) and where it comes from, the owner's GitHub id (`98123906`, from `gh api users/stanleyzhengs0 -q .id`), the first seed, how master's deploys wait for the owner's approval before production, the checks after a deploy (`/api/health` showing the new commit, sign-in, a view landing in `/admin/stats`), and the rollback (Vercel's Instant Rollback; a migration is never rolled back, only fixed forward). *(owner check: the owner reads it once and asks no question it doesn't answer)*
9. Every name the runbook uses (scripts, env vars, routes) exists in the code. *(unit: a test that greps `docs/deploy.md` for `npm run …` and env names and checks `package.json` and `.env.example`)*

### 7. Live on Vercel and Neon

Order 7 · Size M · #23 · **blocked on the owner.** The first real deploy on a `*.vercel.app` URL.

The owner provides: a Vercel account with `stanleyzhengs0/porch` imported (Hobby); the Neon project `gentle-math-75007294` (already linked) connected to Vercel, so Production gets its `production` branch's
`DATABASE_URL` and each preview its own Neon branch; two GitHub OAuth apps (production: callback `https://<vercel production URL>/api/auth/callback/github`;
development: `http://localhost:3000/api/auth/callback/github`) with their IDs and secrets pasted into Vercel and `.env.local`;
`AUTH_SECRET` (`npx auth secret`) in Vercel; a Vercel Protection Bypass for Automation secret (or preview protection off) so the acceptance agent can
open previews.

1. A pull request gets a Vercel preview link whose `/api/health` answers 200 with that pull request's commit, on a Neon preview branch, not production's database. *(CI: the Vercel check on the pull request; the agent fetches `/api/health`)*
2. The production deploy runs the migrations and the seed once; `/` shows the settled bio and handles (#38). *(owner check; screenshot `e2e/shots/live/page-phone.png`)*
3. The owner signs in on production with their GitHub account and lands on `/admin/stats`; a second GitHub account is refused with the wrong-account message. *(owner check; screenshots `e2e/shots/live/login-denied.png`, `live/admin-stats.png`)*
4. The owner can sign in on a preview too, through production's callback (Auth.js's redirect proxy, `AUTH_REDIRECT_PROXY_URL` (chosen)), so the acceptance agent's owner walk works on the preview. *(owner check)*
5. A missing env var in a Vercel environment fails that deploy's start with the variable named in Vercel's logs. *(owner check, once, on a preview with `OWNER_GITHUB_ID` removed and then restored)*
6. Merging to master doesn't change production on its own: production's `/api/health` keeps the old commit until the owner approves (promotes) the new deploy, per the runbook. *(owner check)*
7. A view from the owner's phone appears in `/admin/stats` on production within a minute. *(owner check)*
8. Every gate is green in CI on the merge commit. *(CI)*

### 8. The domain

Order 8 · Size S · #24 · **blocked on the owner.** The product domain in front of the page; the bio link goes out.

The owner provides: the domain (`porch.link` or the owner's pick), bought at a registrar and added in Vercel's Domains with the DNS
records Vercel asks for; the production OAuth app's homepage and callback changed to `https://<domain>/…`; `PORCH_URL` set to
`https://<domain>` in Vercel's Production env.

1. `https://<domain>/stanleyzheng` serves the page over a valid certificate; `http://` and `www.` redirect to `https://<domain>/…` with 308, the path kept (the bio link is `https://<domain>/stanleyzheng`, not the bare domain, so it outlives R2's home page: #52). *(the agent's `curl -I` output on the issue)*
2. The canonical URL and the Open Graph `og:url` are `https://<domain>/stanleyzheng`, and the share card is served. *(the agent reads the meta tags on production)*
3. Sign-in works on the domain and lands on `/admin/stats`. *(owner check)*
4. The bio link `https://<domain>/stanleyzheng`, put in their Instagram, TikTok and YouTube bios, opens the page on their iPhone inside each app's browser, the links open their platform, and Share works. *(owner check; screenshots `e2e/shots/live/instagram.png`, `live/tiktok.png`, `live/youtube.png`)*
5. Those three visits show in `/admin/stats` with Instagram, TikTok and YouTube as where they came from (or Direct where the app sends no referrer, which is said on the issue). *(owner check; screenshot `e2e/shots/live/admin-stats-sources.png`)*
6. Lighthouse ≥ 95 on `https://<domain>/stanleyzheng`, mobile and desktop, SEO included. *(the agent runs `tools/lighthouse.mjs` against the URL and posts the lines)*

### 9. The settled look

#38. The owner settled the page's look on 2026-12-21, in a preview built on the real page. It replaces the first look everywhere.

1. `/` matches the approved preview at phone, tablet and desktop, light and dark, with no sideways overflow at 320 px, a name or bio with nowhere to break included. *(Playwright for the overflow and where "About me" sits; screenshots `e2e/shots/<project>.png`)*
2. Every word, handle, link and the portrait on the page comes from the database. *(Playwright: the long-text state differs from the config in each)*
3. "About me" and its arrow have at least 3:1 contrast on the frame and on the paper, light and dark, and are hidden from screen readers; a link reads as "YouTube, @stanley_zheng", or just its name when it has no handle. *(Playwright)*
4. The words are drawn, with no font of their own to load, so they and the arrow come together on a slow connection. The whole entrance plays on every first load, fast or slow, the arrow drawing itself in; with Reduce Motion everything is simply there, without JavaScript nothing stays hidden, and a tab opened in the background shows the page already finished (not tested: CSS animation timelines advance in a hidden tab). *(Playwright: what the browser started on the load itself, fast and on slow 4G)*
5. Nothing of the first look's own parts is left in the page, the 404, error and sign-in screens, the share card, styles, fonts, fields or tests, and the migration that drops their two columns keeps every other value of a database with rows. *(unit)*
6. "Link copied" is fully visible, over the Polaroid on a phone. *(Playwright)*
7. No photo in `public/` carries camera, location or any other metadata. *(unit)*
8. `/` mobile Performance is no lower than before. *(CI)*

### 10. The owner's page at /stanleyzheng

Order 10 · Size S · #52. The owner decided (2026-12-22) that his page answers at `/stanleyzheng` from R1, so he sets his
Instagram, TikTok and YouTube bios once and they keep working when R2 makes `/` the product's home. The handle is the first
profile's, `ownerHandle` in `src/lib/handle.ts`, which `src/config/porch.ts` hands the seed; the page, `/qr` and the share read it from the profile.

1. `/stanleyzheng` serves the owner's page exactly as `/` does: the same content, look, Open Graph image, share button, entrance and stats beacon. `/` keeps serving it unchanged in R1, with no redirect (R2 replaces `/`). *(Playwright; screenshot `e2e/shots/handle-<project>.png`)*
2. The handle is one place in the code (`ownerHandle` in `src/lib/handle.ts`, which the seed writes to the first profile), lowercase. Any other handle is the 404 before the database is read, so it stays a 404 with the database down. The seed does nothing once any profile exists, so a database seeded before #52 (handle `stanley`) is renamed, not re-seeded (`docs/deploy.md` §6). `/StanleyZheng` and `/stanleyzheng/` redirect (308) to `/stanleyzheng`. Any other unknown path still answers 404 with the not-found screen. The handle is not a reserved name. *(unit: the seed writes `stanleyzheng`, `isReserved(porch.handle)` is false; Playwright: the redirects and the 404)*
3. The canonical URL of both `/` and `/stanleyzheng` is `PORCH_URL/stanleyzheng`, and so is `og:url`. *(Playwright)*
4. Share, the copied link and the copy fallback's field give the `/stanleyzheng` address, from `/` too (the query and hash kept, as before). *(Playwright: the share tests, one from `/?utm_source=x#links`)*
5. `/qr` encodes `PORCH_URL/stanleyzheng?qr`, so printed codes outlive R2, and the address under it and the code's text alternative read `<host>/stanleyzheng`. A scan still counts once as "QR code", and the address bar drops only the `qr` marker. *(unit: `qr.test.ts`; Playwright: `qr.spec.ts`)*
6. A visit on either address counts in `/admin/stats` as now, once each; a redirected visit (`/StanleyZheng`) counts once. *(Playwright)*
7. Lighthouse lists `/stanleyzheng` (public, SEO included), mobile and desktop. *(CI)*
