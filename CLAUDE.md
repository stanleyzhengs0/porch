# Porch

Stanley's own link-in-bio page, modelled on Linktree: one owner in R1, built SaaS-shaped for R2's sign-up (then `/` is the
product's home and his page `/<handle>`, so his bios must point there). Next.js 16, React 19, TypeScript, plain CSS.
R1's built stories are merged (the page and stats, share's copy fallback, ready to deploy, `/qr`, a steady Lighthouse gate);
going live (#23, #24) waits on the owner.

**The plan is [`docs/plan.md`](docs/plan.md)** (releases, architecture, the loop). **The product requirements are [`SPEC.md`](SPEC.md)**: the page, the backlog (P-n) with each item's done-when, and the gates.
Don't ask the owner for requirements the spec answers; where it is silent, do what Linktree does, and say so in the PR.
**The look is [`mocks/a/index.html`](mocks/a/index.html)**, in the portfolio's style; nothing ships that drifts from it.
**Code: load `ponytail:ponytail` (full) before writing any code, and `ponytail:ponytail-review` before handing a change off.** The smallest complete change: reuse what `src/` has, no dependency for a few lines, no option or abstraction nobody asked for; never cut validation, security, accessibility or error handling.

## Code map

| File | Owns |
|---|---|
| `src/config/porch.ts` | the seed's input only (the first profile, its handle and its links); no app code imports it (`portrait.test.ts`: the photo carries no metadata) |
| `src/app/page.tsx` | the page, read from the database per request: Polaroid with "About me", name, bio, the visible links; its title and description; every account's at `/<handle>` (#66; `[handle]/` re-exports it and the share card's files; another case or an older name redirects, and an unknown one is the 404; the operator's, `ownerHandle` in `src/lib/handle.ts`, is at `/` too), whose address is its canonical, the share's and the QR code's |
| `src/app/globals.css` | every style, ported from the mock (tokens, light and dark), and the entrance (CSS animations, no script) |
| `src/app/layout.tsx` | the font, `metadataBase` |
| `src/app/not-found.tsx`, `error.tsx` | the 404 and 500 screens (`components/notice.tsx`: an empty Polaroid and a line); with sign-up open the 404 is S25, which offers the address's name (the proxy's `x-path`) if `handleFree` says it can be claimed; `e2e/public-page.spec.ts` |
| `src/app/opengraph-image.tsx` | the share card (`twitter-image.tsx` re-exports it) |
| `src/components/` | `Share` (client), `AboutMe` (the words as outlines, and the arrow), the platform `marks`, `Notice`; the beacon is `src/lib/beacon-script.ts`, inlined (tested in `beacon-script.test.ts`) |
| `src/app/qr/`, `src/lib/qr.ts` | the QR code to show in person (#13): drawn on the server from `uqr`, `PORCH_URL/<handle>?qr` (stats' "QR code", `qrSource`), noindex; `apple-icon.tsx` its Home Screen icon; tested by decoding the drawn path (`qr.test.ts`) and the screenshots (`e2e/qr.spec.ts`) |
| `src/lib/stats.ts` | P-2's rules (tested); `reserved.ts`: the names no handle can take (tested, with a walk of `src/app`'s top level) |
| `src/lib/handle.ts`, `held.ts` | which names can be a handle (R2.5): `handleProblem`, S7's words for one nobody can claim; `held.ts`, the well-known names, matched by how they look; `claimHandle` in `src/db/index.ts` applies both, settles the race and refuses retired names (tested in `handle-*.test.ts`, here and in `src/db/`) |
| `src/lib/signin.ts`, `src/auth.ts`, `src/app/login/`, `src/app/api/auth/` | owner sign-in (#21): Auth.js with GitHub and database sessions; `signin.ts` is the config and its rules, `isOwner` (GitHub's numeric id equals `OWNER_GITHUB_ID`) and `landing` (`next` under `/admin`), tested in `signin.test.ts`, the whole round trip in `src/db/auth.test.ts` (GitHub's tokens never kept); `session-cookie.ts`'s `hasSession`, the proxy's cookie look (it imports nothing, so the proxy never bundles the database code); the session's `owner` flag, from `accounts` on every read; `auth.ts` hands it to NextAuth and holds `owner()`, every `/admin` page's first check; `/login` and its errors; GitHub is anyone's while open (#68), with only its verified primary address, so an address on a user is always a confirmed one: `src/db/github-signin.test.ts`, `e2e/github.spec.ts` |
| `src/app/login/`, `src/app/signup/`, `src/components/email-link.tsx` | signing in with an emailed link (#65, S3 to S6): `login/actions.ts`'s `emailLink` counts the try (`underLimit`) before anything is sent; `/login/confirm` only looks at the link (`linkLive`), its button uses it at Auth.js's callback; `PORCH_OPEN` (`signUpOpen` in `signin.ts`) unset is closed: `/signup` says so and `/login` is GitHub alone; tested in `signin-email.test.ts`, `src/db/signin-closed.test.ts`, `e2e/signin-email.spec.ts` and `e2e/signin-email-look.spec.ts` (the screens and their states) |
| `src/app/welcome/` | S7 (#67): someone signed in with no page (`signedIn()` in `src/auth.ts`; the stats page and `/signup` send them here) picks a name, answered live by `answer/route.ts`, and gets a page: `makePage` in `src/db/index.ts`, the page and its first name in one transaction, one page per user. A name brought to `/signup?handle=` travels in the emailed link's `next`; closed, it shows `/signup`'s words (`components/closed.tsx`); `e2e/welcome.spec.ts`, `welcome-slow.spec.ts` (a broken connection, and closed again). With no address from GitHub (#68) it asks for one first: `make()` sends E2 (`sendConfirm` in `signin.ts`), and its link's button (`confirm`, on `/login/confirm`) sets the address and makes the page, only for the account that asked; `e2e/github-safe.spec.ts` |
| `src/db/` (`states.ts`: the long state's profile and links, unlike the config in every shown field) | the database: `schema.ts` (the tables), `index.ts` (every read and write, each taking the profile's id first except `firstProfileId`, `authAdapter` (Auth.js's tables, which have no profile) and R2.1's three that find the page: `profileOfUser` and `tieFirstProfile` (the session's user; `owner()` in `src/auth.ts` returns that page's id) and `profileByHandle` (the address; `handles` holds every name a page has or had); nothing outside `src/db/` imports Drizzle or the driver), `client.ts` (opened on first query), `seed.ts`, `fresh.ts` (and its e2e states: bare, empty, long, edit); tested in `db.test.ts` on a throwaway database; `isolation.test.ts` proves two profiles can't reach each other's rows through any export (a new export needs a case there) |
| `drizzle/`, `drizzle.config.ts` | the migrations `drizzle-kit generate` wrote from `schema.ts`; never edit one by hand |
| `src/app/api/hit/route.ts`, `src/app/admin/stats/page.tsx`, `src/proxy.ts` | the beacon's endpoint, the stats page (`admin/layout.tsx`: every `/admin` page `noindex`), the proxy: every page's content policy with its nonce, `no-store`, `noindex` and no framing for admin, sign-in and the desk (#63, `e2e/headers.spec.ts`), and every `/admin` path without a session cookie sent to `/login` |
| `src/lib/env.ts`, `src/instrumentation.ts`, `.env.example` | the env check (#22): `envNames` and `envProblems`, pure (tested in `env.test.ts`, with `.env.example`'s list), run at server start by `instrumentation.ts`, never during `next build`; a bad env exits with `Missing or invalid env: <names>`, never a value (`tools/start-check.mjs`, a CI step) |
| `src/app/api/health/route.ts`, `src/lib/health.ts` | `/api/health` (#22): public, `select 1` within 2 s (`ping` in `src/db/index.ts`), the commit from `VERCEL_GIT_COMMIT_SHA` or `dev`, `no-store`; tested in `health.test.ts` and `e2e/health.spec.ts` |
| `src/lib/link-address.ts` | the one check for a link's address (#69): `linkAddress`, the address to save and to show, or undefined; the page runs it on every link it reads; `platformOf`, the platform by host; the hit endpoint too, on a click; tested in `link-address*.test.ts`, `link-platform.test.ts`, `src/db/link-clicks.test.ts` and `e2e/link-address.spec.ts` |
| `src/lib/mail.ts`, `src/app/api/email/events/`, `src/app/ops/` | email (#62): `sendEmail`, the only way out (plain text, once per page and key in `sent_emails`), and `bounceEvent`, Resend's signed webhook; a bounce puts the banner on `/admin` (`admin/layout.tsx`) and a row on the operator's desk, `/ops`; tested in `mail-*.test.ts` and `e2e/bounce.spec.ts` |
| `vercel.json`, `docs/deploy.md` | Vercel's build command (`npm run db:migrate && next build`); the owner's runbook, whose names `src/lib/deploy.test.ts` checks against the code |
| `e2e/*.spec.ts` | Playwright (`e2e/owner.ts`: the owner's session written to the database, as GitHub's round trip would) at phone, tablet, desktop × light, dark (axe in `a11y.spec.ts`); `states.spec.ts` on a server per state, `edit.spec.ts` (its own project) on one whose rows it changes, `fresh.setup.ts` first; saves `e2e/shots/` for QA |
| `tools/lighthouse.mjs` | the Lighthouse gate and its list of pages |
| `tools/card.mjs` | moves a card on the GitHub board and comments on its issue |
| `mocks/app/index.html` | the whole app after R1, clickable, for approval and QA: every screen and state of `docs/app/requirements.md` has its own address (`#S8/empty`, `#E6/back`), `#creators` hides the review tool, `#index` brings it back. Generated: edit `mocks/app/src/`, run `node mocks/app/build.mjs`, then `node mocks/app/check.mjs` (about 12 minutes; `states words`, `axe`, `journeys` or `motion` alone). A new state goes in `src/states.js` |
| `mocks/home/a.html`, `b.html` | two candidate home pages (S1) for the owner to choose from: A "Know what works" (tap Noor's posts in a stats card), B "Looks like you" (flip three made-up creators' pages). Stubbed content only, no price. Generated: edit `mocks/home/src/`, run `node mocks/home/build.mjs` |
| `docs/agents.md`, `docs/qa.md` | each agent's brief, QA's rubric (`docs/run-log.md`: history up to the move to GitHub) |

## Commands

**Postgres on the Mac** (once): `brew install postgresql@17 && brew services start postgresql@17`, then
`/opt/homebrew/opt/postgresql@17/bin/createdb porch_dev`, and in your shell profile
`export DATABASE_URL=postgres://localhost:5432/porch_dev` (put the same line, without `export`, in `.env.local` for `next dev`).
Never put a Neon URL in this checkout's `.env.local`: Next loads it for every test server. `src/db/fresh.ts` refuses any
non-local database, but the app's own writes don't. Neon (`neon.ts`, `.neon`) is production's, set in Vercel by story #23.
Every gate needs `DATABASE_URL`: the unit tests make and drop their own `porch_test_<pid>`, Playwright and Lighthouse
recreate `porch_e2e` and `porch_lh` on the same server each run. CI uses a `postgres:17` service container.

**Env for sign-in** (#21; `.env.local` in development, Vercel for previews and production): `AUTH_SECRET` (`npx auth secret`),
`AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` (the GitHub OAuth app; callback `<origin>/api/auth/callback/github`), and `OWNER_GITHUB_ID`
(the owner's numeric id, `gh api users/<login> -q .id`; unset lets nobody in). `next start` off Vercel also needs `AUTH_TRUST_HOST=1`
(the tests set it; Vercel and `next dev` don't need it). Tests never reach GitHub: `playwright.config.ts` and `tools/lighthouse.mjs` set stand-ins.

- Deploying: [`docs/deploy.md`](docs/deploy.md), the runbook. `node tools/start-check.mjs` (after a build) proves a missing env stops the server.
- `npm run db:migrate` — apply `drizzle/` to `DATABASE_URL`. `npm run db:seed` — the first profile and its links from `src/config/porch.ts`, once (it does nothing once any profile exists; a local database seeded before #52 holds the handle `stanley`: rename it, `UPDATE profiles SET handle = 'stanleyzheng' WHERE handle = 'stanley'`, rather than re-seeding). `node src/db/fresh.ts` — drop, recreate, migrate and seed `DATABASE_URL`'s database.
- A schema change: edit `src/db/schema.ts`, then `npx drizzle-kit generate --name <what>` and commit the new migration; CI fails if the schema and `drizzle/` disagree.
- `npm run gates` — everything a story must pass: `npm run check` (unit tests, types, build, Playwright with axe), then `npm run lighthouse`. CI runs it on every pull request.
- `npm run check` — the fast gates, before every commit.
- `npm test` — unit tests (`node --test`, no framework). `npm run e2e` — Playwright on the built app.
- `npm run lighthouse` — ≥ 95 on every page in `tools/lighthouse.mjs`, mobile and desktop; SEO on public pages. Add each new page there.

## The loop (how the team works)

The owner starts it from a session in this folder: `/loop run the Porch loop to the MVP` (it runs release after release to the finish line in `docs/plan.md` §5: R3 live with sign-up open). **The board is GitHub:**
[the Porch project](https://github.com/users/stanleyzhengs0/projects/3) (epic = a release's parent issue, story = an issue
under it, subtask = a sub-issue). The next card is the first story `In progress`, else the top `To do` in the release asked for.
The state lives in GitHub, so a new or compacted session resumes from the board. Briefs for every agent: [`docs/agents.md`](docs/agents.md).

1. **Requirements**: R1's are in `SPEC.md`. From R2 they are written already: a story's acceptance is its requirement rows (named on its issue) in `docs/app/requirements.md`, with the screens, emails and motions those rows name, and its stories are issues under the release's epic. If a row is wrong or unbuildable, fix it there first, run `node docs/app/check.mjs`, and say so in the pull request.
2. **Build**, on a branch `R<n>-<issue>-<slug>`: failing tests first, one per testable criterion; then the code; then
   self-check (`npm run gates` green, the screenshots critiqued against the criteria, up to three rounds). Push the branch and
   open a pull request whose body says `Closes #<issue>` and lists each criterion with its proof.
3. **QA and review**, in parallel: spawn `QA: R<n>-<issue>` and `review: R<n>-<issue>`. A QA FAIL or a must-fix finding goes
   back to step 2; then a fresh QA agent and the same reviewer's re-check. Each posts its report as a pull request comment.
4. **Land**: when CI is green (`gh pr checks --watch`), QA passed and review is clean: `gh pr merge --squash --delete-branch`.
   The issue closes itself. Never push to `master`, never merge with `--admin`.
5. **Release**: when a release's stories are Done, spawn `acceptance: R<n>` on the latest Vercel preview (a production build on the Mac, `npm run build && npm start` with the stand-ins, until the owner sets Vercel up); anything it fails
   becomes a `bug` issue and the loop goes on. When it passes, close the epic and start the next release. After R3, run `acceptance: MVP` (`docs/plan.md` §5) until a full walk finds nothing; then stop and tell the owner the MVP is ready to try on the Mac (`npm run build && npm start`).

**Show progress.** At every step, move the card and say so on the issue in one command:
`node tools/card.mjs <issue> "<status>" "<agent>: <what happened>"`
(statuses: To do, In progress, In QA, In review, Done, Blocked). Name each agent for its job, as in `docs/agents.md`.

**Stop and tell the owner** (a push notification, the card `Blocked`, the `blocked-on-owner` label, and a comment saying
exactly what to do) only when: a release is ready for approval; the same criterion fails QA, or the same review finding comes back, twice in a row; or a story's third QA round fails; or it truly needs
the owner (an account, money, a real handle). A release passing acceptance is not a stop (`docs/plan.md` §5). Everything else is decided by `docs/plan.md`, `docs/app/` (its decisions tables) and `SPEC.md`'s decisions table:
where they're silent, do what Linktree does and say so in the pull request.

## Rules

- Never edit a test or a gate to make it pass. "Done" means `npm run check` passed and QA graded it; say which.
- Commits and pull requests: no co-author line, no Claude attribution, no "Generated with Claude Code" footer.
- Secrets in `.env.local` only, never committed. No third-party trackers: analytics stay first-party, no cookies.
- Every change works at 390, 768 and 1440 px, light and dark, with VoiceOver and the keyboard.
