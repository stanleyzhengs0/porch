# Porch: the plan

Decided with the owner on 2026-12-19. Everything the team builds traces to this page; `SPEC.md` holds each release's
acceptance criteria, GitHub Issues holds the work, `CLAUDE.md` holds the rules.

## 1. The goal

**Now:** one link for every bio that opens Stanley's page in his portfolio's style, with private stats on who visits and
what they tap. **Later:** Porch as a product: anyone signs up, claims `porch.link/<handle>`, builds a page and reads its
stats; paid features follow. Day one needs only the page live; everything else ships as releases.

## 2. Releases

| Release | Ships | Done when | Needs from the owner |
|---|---|---|---|
| **R1 Go live** | The page and analytics on Vercel, Postgres (Neon), the product domain, owner login with GitHub; built SaaS-shaped (§3) | The bio link works on a phone from Instagram, TikTok and YouTube; /admin/stats shows real visits; every gate green in CI; the owner approved the production deploy | Setup list (§6) |
| **R2 SaaS foundation** | Sign-up (GitHub and email), claim a handle, `porch.link/<handle>`, each account's own page and stats, account deletion | A second account can sign up and build a page, and never see the first one's data (isolation tests) | Decide to sell; privacy policy and terms text |
| **R3 Edit without code** | The editor: add, reorder, hide, schedule links; profile and bio; live preview | An owner edits on a phone and the public page changes at once | — |
| **R4 Make it yours** | Themes and the accent colour; QR code | Five presets in the portfolio's family, previewed live; QR as PNG and SVG | — |
| **R5 Grow** | Latest YouTube video embed; email signup with export | Signups stored and exported as CSV, double opt-in by real email | An email service (Resend) |
| **R6 Pro** | Plans and billing (Stripe), the paid features chosen then | Decided at R2's end, from real use | Stripe account, prices |

Each release: requirements first, then stories, then the loop, then the acceptance run, then the owner's approval, then
production. Paused from the old backlog: P-3 to P-8 are R3 to R5, rebuilt for many users.

## 3. How it's built to scale (all in R1)

| Decision | Choice | Why now |
|---|---|---|
| Stack | Next.js 16 App Router, React 19, TypeScript, plain CSS; Vercel | Already built; Vercel runs it without config |
| Database | Postgres on Neon (project `gentle-math-75007294`, linked 2026-12-19 with `neon init`; `neon.ts` holds its branch policy), Drizzle for the schema and migrations in `drizzle/` | Migrations from the first table; the SQLite stand-in goes |
| Tenancy | Every table has `profile_id`. Every read and write goes through `src/db/` functions that take a profile; no query elsewhere | Going from one profile to many is adding rows, not migrating |
| Isolation test | A test makes two profiles and proves neither can read, count or edit the other's data, through every `src/db/` function | The SaaS bug that costs the most, caught before user two |
| Data model (R1) | `profiles` (handle, name, bio, portrait, time zone, theme), `links` (profile, platform, label, handle, url, position, visible), `hits` (profile, ts, kind, link, source, device), `users` and `sessions` from the auth library | The config file becomes the first profile's rows |
| URLs | `/` is the owner's page until R2 makes it the product's home, and from R1 it is also at `/stanleyzheng` (#52), where his bios and the QR code point; private pages under `/admin/…` (`/admin/stats` now); `/api/…`; a reserved-names list (admin, api, login, signup, stats, settings, help, …) that R2's handles can't take | Moving routes after people share links breaks them |
| Login | Auth.js with GitHub; R1 lets exactly one GitHub account in (the owner); R2 opens sign-up | Sign-up becomes a setting, not a rewrite |
| Config and secrets | Env vars only (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID/SECRET`, `OWNER_GITHUB_ID`), validated at startup; Vercel holds production's; `.env.local` for development, never committed | One switch per environment |
| Privacy | No cookies for visitors, no IP stored, no third parties (P-2's rules, kept) | It's the product's promise, and simpler law |
| Errors | Vercel's logs and a `/api/health` check; an error tracker (Sentry) when there are users | Enough for one owner |
| Not now | Billing, plans, per-user custom domains, analytics rollups, a CMS, caching layers | Each is a column or a service later; none changes what R1 builds |

## 4. How the work runs

**Tracker: GitHub Issues and [the Porch project](https://github.com/users/stanleyzhengs0/projects/3)** (replaced the local board on 2026-12-19).
- Epics are parent issues (one per release); stories are issues under them; subtasks are sub-issues.
- Fields: Status (To do, In progress, In QA, In review, Done, Blocked), Release (R1…), Size (S/M/L).
- Labels: `story`, `epic`, `bug`, `blocked-on-owner`.
- Views: Board (by status), Release (table), Roadmap.

**Code flow.**
- A branch per story (`R1-3-drizzle`), a pull request that says `Closes #n`.
- GitHub Actions runs `npm run gates` on every pull request, and Vercel makes a preview link for each one.
- The loop merges its own pull request when the gates, QA and review pass.
- Production deploys from `master` only after the owner approves the release (a protected `production` environment).

**The gates** (`npm run gates`, the same on the Mac and in CI):
- unit tests
- types
- build
- Playwright at 390, 768 and 1440 px in light and dark
- axe
- Lighthouse ≥ 95 (SEO on public pages)
- the isolation test
- migrations apply cleanly to an empty database

## 5. The self-evaluation loop

| Step | Who | Proves |
|---|---|---|
| 1. Requirements | `requirements` agent, once per release | Each story's numbered acceptance criteria in `SPEC.md`, taken from Linktree's behaviour and the decisions; the issues created |
| 2. Evals first | builder | A failing test for every testable criterion, before code |
| 3. Build and self-check | builder | The gates green; its own screenshots critiqued against the criteria for up to three rounds |
| 4. CI | GitHub Actions | The same gates on a clean machine; a preview link |
| 5. QA | a fresh `QA` agent each round | Every criterion PASS with its proof, the rubric in `docs/qa.md` |
| 6. Review | `review` agent, then its own re-check | Security, data loss, edges, isolation, whether the tests prove the criteria |
| 7. Land | the loop | Merge, issue closed, card Done, a comment with the proof |
| 8. Release acceptance | `acceptance` agent, once per release | The whole release walked as a visitor and as the owner on the preview; every criterion re-graded |
| 9. Owner approval | the owner | Approve the production deploy, or send back a bug issue |

**Progress.** Every agent comments on its issue as it starts and ends each step. The board shows where everything is, and
pull requests show the checks. The owner gets a push notification at each release's approval and at every stop.

**Stop rules.** The loop stops and asks only when:
- the release is ready for approval
- the same criterion fails QA, or the same review finding comes back, twice in a row; or a story's third QA round fails
- it needs something only the owner has (an account, money, a decision the plan doesn't make)

**Memory.** The loop's state is GitHub (issues, pull requests, comments), not the conversation, so a compacted or new
session picks up exactly where the last one stopped: the first `In progress` card, else the next `To do`.

**Budget.** One release per `/loop` run; the owner starts the next one after approving.

## 6. Setup the owner does once (about 30 minutes)

Each item blocks the loop until it's done; the agents can't do these for you.

1. **GitHub CLI permission for Projects:** run `! gh auth refresh -s project` in Claude Code. Your login has `repo` but
   not `project`.
2. **Repo and push:** say yes, and I create the private `stanleyzhengs0/porch`, push, and turn on branch protection
   (`master` needs green checks).
3. **Vercel:** sign in at vercel.com with GitHub, then import `porch` (free Hobby plan; it's personal for now, and moving
   to Pro, $20 a month, is needed before it earns money).
4. **Neon:** done 2026-12-19. Project `gentle-math-75007294` (org `org-holy-king-37190232`), linked with `neon init`. Story #23 connects Vercel to it.
5. **GitHub OAuth app:** GitHub Settings, then Developer settings, then OAuth Apps, then New. The callback is
   `https://<domain>/api/auth/callback/github`. Paste the ID and secret into Vercel's env vars (I'll give you the exact
   list), and a second app for `localhost:3000` into `.env.local`.
6. **The domain:** check `porch.link` (or your pick) at a registrar, buy it, and add it in Vercel's Domains. Not needed until
   R1's last story.
7. **Your handles and bio:** done 2026-12-21 (#38).
8. **Permissions for the loop:**
   - I widen `.claude/settings.json` to allow `git push` to branches, `gh issue`, `gh pr`, `gh project` and `gh run`.
   - I deny pushing to `master`, `vercel --prod`, and changing repo settings.
9. **Start it:**
   ```
   cd ~/Developer/porch
   claude
   /loop run the Porch loop on R1
   ```

## 7. Risks and how they're handled

| Risk | Handling |
|---|---|
| A long run fills the context | State lives in GitHub; every step is resumable from the board |
| The loop grades itself too kindly | Fresh QA agents; tests written before code; CI on a clean machine; the owner approves each release |
| A test is edited to pass | Forbidden by the rules; review checks test diffs; a changed criterion changes `SPEC.md` first |
| A production mistake | Only `master` deploys, only after approval; Vercel's instant rollback |
| Secrets leak | Env vars only; `.env*` git-ignored; review checks every diff for secrets |
| Costs | Everything here is free at one owner's traffic; Neon and Vercel limits are watched at R2 |
| Linktree look-alike | Porch's own name, look and copy; no Linktree branding or wording |
