# Outro: the plan

Decided with the owner on 2026-12-19; releases R2 onward decided again on 2026-12-21. Everything the team builds traces to this page.
`SPEC.md` holds R1's acceptance criteria; **[`docs/app/`](app/) holds the whole app after R1**:
[requirements](app/requirements.md) (every screen, rule and word), [stories](app/stories.md) (the build order),
[data](app/data.md), [motion](app/motion.md) and [local proof](app/local-proof.md). GitHub Issues holds the work, `CLAUDE.md`
the rules. For R2 onward, `docs/app/` wins over `SPEC.md`'s decisions table and backlog, which describe the one-owner page.

## 1. The goal

**Now:** one link for every bio that opens the owner's page in the style of the owner's portfolio, with private stats on who visits and
what they tap. **Next:** Outro as a product, **the link you own**. Anyone claims `outro.link/<handle>`, builds a page on a
phone and reads its stats. It answers what people complain about in other tools:

| Complaint | Outro's answer | Release |
|---|---|---|
| The product shut down and took my page with it | Download the whole page and its data at any time; your own domain | R2, R6 |
| A renewal surprised me | A reminder 30 and 7 days before, one-tap cancel, money back for 14 days | R6 |
| My page was suspended without warning | A warning with 7 days to fix it, an appeal a person answers, and the download stays open | R2 |
| Basic features cost money | The free plan has the page, themes, scheduling, stats, a link per post, QR code, video and email sign-ups | R2 to R5 |
| Switching is hard | Import from Linktree | R4 |

New, beyond answering complaints: a separate link per post or video that shows which one sent people (R2, free), and broken-link alerts (R4).

**Out:** selling products, courses, AI tools, any cut of sales.

**Money:** a free plan, and one paid plan at $29 a year. Which post sent people, with a link per post, is free and ships in R2 (the owner, 2026-12-22). The $29 plan holds what is left: own domain, no Outro logo, and full stats (which app sent people, where they came from, 12 months instead of 30 days). No price on the home page.
**Open question for the creator conversations:** with post links free, the plan's strongest reason to pay is gone. Ask whether an own domain, no logo and fuller stats are worth $29 a year to them; the answer decides whether the payment check and R6 go ahead as they are. No new paid features are added until then.

**The look:** the settled public page's paper style (#38) for the whole app. The owner approves a mock of every screen before any R2 story is built.

## 2. Releases

**Changing (the owner, 2026-12-28):** the first version is the page plus profile and link customization; analytics comes next; selling is cut; pricing and payment come last. The new order is in [`docs/app/growth.md`](app/growth.md) §0 and §5. The table below and `docs/app/stories.md` follow it (renumbered 2026-12-28).

| Release | Ships | Done when | Needs from the owner |
|---|---|---|---|
| **R1 Go live** | The page and analytics on Vercel, Postgres (Neon), the product domain, owner login with GitHub; the owner's page at `/` and `/stanleyzheng`, where the owner's bios point; built SaaS-shaped (§3) | The bio link works on a phone from Instagram, TikTok and YouTube; /admin/stats shows real visits; every gate green in CI; the owner approved the production deploy | Setup list (§6) |
| **Gate: would anyone switch?** | No code and no money. The owner shows the mock to 15 to 20 creators and asks for early access sign-ups. Half see the headline "A beautiful page for your links, free"; half see "See which post sent them" (the review research found no one asking for per-post stats, docs/research/competitor-reviews.md §5), and which half signs up more decides what S1 leads with and how much of R3 is built first | 5 creators say they would put a Outro link in their bio and leave an email for early access: R2 starts. Nobody does: Outro stays the owner's own page (`/` and sign-up stay as they are). One to four: the owner decides | The conversations |
| **R2 Anyone can have a page** | Sign-up (GitHub and email), claiming a handle, the editor with live preview, the Look screen (profile: Polaroid or circle, edge, background, banner; links: shape, fill, colour, icons), each account's page, a link per post, the QR code, full download, account deletion, reports and the desk. Visits and post links are counted from the start, with no stats screen yet | A creator signs up, styles the profile and links, shares the QR code; every visit is counted | Nothing new |
| **R3 Analytics** | The stats screen for every page: totals, views by day, stats by post, which app and where they came from, devices, 12 months; then the home page and the switch that opens sign-up | A creator sees which post sent people, with the history counted since R2 | Turning on `PORCH_OPEN` |
| **R4 Easy to switch, easy to keep** | Scheduled links, import from Linktree, broken-link checks with alerts | A creator moves a Linktree page in under five minutes and hears about a dead link within a week | Nothing new |
| **R5 Grow** | A YouTube video on the page; email sign-ups with export | Sign-ups are confirmed by email, stored, exported as CSV, and people can leave | The data-processing terms read by a lawyer |
| **R6 Pricing, last** | The payment check first (ask early creators to prepay), then a paid plan: checkout, reminders, cancel, refund, failed and disputed payments, own domain, no Outro logo. What it costs and what it holds are decided then (the owner, 2026-12-28) | A creator pays, connects a domain and can cancel in one tap | A Stripe account, live keys, a Vercel API token, the tax answer |

**R2 waits for the gate** (the owner, 2026-12-21): the owner runs it as soon as the mock is approved, so a "no" saves R2's build too.
R1 doesn't wait for it.

Each release: its stories from `docs/app/stories.md` become issues, then the loop, then the acceptance run, then the owner's
approval, then production. Old numbers: the epics #2 to #6 and backlog items P-3 to P-8 are replaced by this table
(R6 Pro became R3, and on 2026-12-28 pricing moved to R6 and analytics to R3; five themes became the Look screen's choices).

## 3. How it's built to scale (all in R1)

| Decision | Choice | Why now |
|---|---|---|
| Stack | Next.js 16 App Router, React 19, TypeScript, plain CSS; Vercel | Already built; Vercel runs it without config |
| Database | Postgres on Neon (project `gentle-math-75007294`, linked 2026-12-19 with `neon init`; `neon.ts` holds its branch policy), Drizzle for the schema and migrations in `drizzle/` | Migrations from the first table; the SQLite stand-in goes |
| Tenancy | Every table has `profile_id`. Every read and write goes through `src/db/` functions that take a profile; no query elsewhere | Going from one profile to many is adding rows, not migrating |
| Isolation test | A test makes two profiles and proves neither can read, count or edit the other's data, through every `src/db/` function | The SaaS bug that costs the most, caught before user two |
| Data model (R1) | `profiles` (handle, name, bio, portrait, time zone, theme), `links` (profile, platform, label, handle, url, position, visible), `hits` (profile, ts, kind, link, source, device), `users` and `sessions` from the auth library | The config file becomes the first profile's rows |
| URLs | In R1 the owner's page is served at both `/` and `/stanleyzheng` (no redirect, #52), with the canonical URL at `/stanleyzheng`, where the owner's bios and the QR code point, until R2's sign-up makes `/` the product home (`PORCH_OPEN`); private pages under `/admin/…` (`/admin/stats` now); `/api/…`; a reserved-names list (admin, api, login, signup, stats, settings, help, …) that handles can't take | Moving routes after people share links breaks them |
| Login | Auth.js with GitHub; R1 lets exactly one GitHub account in (the owner); R2 adds email links and opens sign-up | Sign-up becomes a setting, not a rewrite |
| Config and secrets | Env vars only (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID/SECRET`, `OWNER_GITHUB_ID`), validated at startup; R2 onward adds one key per outside service (`docs/app/local-proof.md`); Vercel holds production's; `.env.local` for development, never committed | One switch per environment |
| Privacy | No cookies for visitors, no IP stored, no third parties (P-2's rules, kept) | It's the product's promise, and simpler law |
| Errors | Vercel's logs and a `/api/health` check; an error tracker is decided at R2's acceptance run, since it would be a new third party | Enough for one owner |
| Not in R1 | Billing, plans and own domains (R6); analytics rollups, a CMS, caching layers (when traffic asks for them) | Each is a table or a service later (`docs/app/data.md`); none changes what R1 builds |

## 4. How the work runs

**Tracker: GitHub Issues and [the Porch project](https://github.com/users/stanleyzhengs0/projects/3)** (replaced the local board on 2026-12-19).
- Epics are parent issues (one per release); stories are issues under them; subtasks are sub-issues.
- Fields: Status (To do, In progress, In QA, In review, Done, Blocked), Release (R1…), Size (S/M/L).
- Labels: `story`, `epic`, `bug`, `blocked-on-owner`.
- Views: Board (by status), Release (table), Roadmap.

**Code flow.**
- A branch per story (`R1-3-drizzle`), a pull request that says `Closes #n`.
- GitHub Actions runs `npm run gates` on every pull request, and Vercel makes a preview link for each one.
- The loop merges its own pull request when the gates, QA and review pass: a normal merge, never an admin override.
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
| 1. Requirements | R1: `requirements` agent. R2 onward: written for the whole app in `docs/app/`; at each release's start the agent only turns that release's stories into issues | Every requirement has an ID, a pass/fail check and exactly one story (`node docs/app/check.mjs`); the issues created |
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

**The finish line (the owner, 2026-12-28).** The MVP is done when R2 and R3 run complete on the owner's Mac (a production build, the stand-ins, sign-up on) and pass **MVP acceptance** below, so the owner can open it, go through every screen and test everything. Going live (Vercel, Neon, the domain) comes after, as its own step. R2 and R3 are built now, sign-up off, while the owner runs the creator conversations (the gate) alongside; their answers may change R3's words before `PORCH_OPEN` turns on, not the order of work. R4 to R6 are later runs.

**Stop rules.** The loop stops and asks only when:
- a production deploy needs the owner's approval
- the same criterion fails QA, or the same review finding comes back, twice in a row; or a story's third QA round fails
- it needs something only the owner has (an account, money, a decision the plan doesn't make)

Until the owner's accounts exist, nothing waits on them: services run as the local stand-ins in `docs/app/local-proof.md`, and release acceptance runs on a production build on the Mac instead of a Vercel preview.

**MVP acceptance** (after R3's release acceptance): a fresh `acceptance: MVP` agent walks every journey in `docs/app/requirements.md` (J1 onward) end to end as a visitor, a new creator and the owner, on a phone, a tablet and a desktop width, light and dark, keyboard only, and tries each of `docs/qa.md`'s standing breaks on every screen (long text, empty, slow and failing services, two tabs, a reload mid-change, a bad address). Every failure becomes a `bug` issue that goes through the same build, QA and review as a story. Then a new acceptance agent walks it all again; the MVP is done on the first full walk that finds nothing, with the gates green.

**When the spec and the mock disagree,** the spec wins: QA grades against `docs/app/`, and the loop changes the design canvas to match. A change the owner asks for on the canvas goes into the spec first.

**The name.** The product is **Outro**, at `outro.link` (the owner, 2026-12-28), until the owner settles it; the repo, the board and internal names (`PORCH_*`, the test databases) stay "porch". The name, the domain and the logo come from one file (`src/lib/brand.ts`, BRAND-1), so a rename is that file. The owner picks the name before the domain story (#24).

**Memory.** The loop's state is GitHub (issues, pull requests, comments), not the conversation, so a compacted or new
session picks up exactly where the last one stopped: the first `In progress` card, else the next `To do`.

**Budget.** The loop runs release after release until the finish line, one story at a time; the owner gets a push notification at each merge and at every stop.

## 6. Setup the owner does once (about 30 minutes)

Each item blocks the loop until it's done; the agents can't do these for you.

1. **GitHub CLI permission for Projects:** run `! gh auth refresh -s project` in Claude Code. Your login has `repo` but
   not `project`.
2. **Repo and push:** say yes, and I create the private `stanleyzhengs0/porch`, push, and turn on branch protection
   (`master` needs green checks).
3. **Vercel:** sign in at vercel.com with GitHub, then import `porch` (free Hobby plan; it's personal for now, and moving
   to Pro, $20 a month, is needed before sign-up opens: Hobby is for "personal or non-commercial use",
   [Vercel's terms](https://vercel.com/legal/terms)).
4. **Neon:** done 2026-12-19. Project `gentle-math-75007294` (org `org-holy-king-37190232`), linked with `neon init`. Story #23 connects Vercel to it.
5. **GitHub OAuth app:** GitHub Settings, then Developer settings, then OAuth Apps, then New. The callback is
   `https://<domain>/api/auth/callback/github`. Paste the ID and secret into Vercel's env vars (I'll give you the exact
   list), and a second app for `localhost:3000` into `.env.local`.
6. **The domain:** check `outro.link` (or your pick) at a registrar, buy it, and add it in Vercel's Domains. Not needed until
   R1's last story.
7. **Your handles and bio:** done 2026-12-21 (#38). Once R1 is live, point your TikTok and Instagram bios at `outro.link/stanleyzheng`.
8. **Permissions for the loop:**
   - I widen `.claude/settings.json` to allow `git push` to branches, `gh issue`, `gh pr`, `gh project` and `gh run`.
   - I deny pushing to `master`, `vercel --prod`, and changing repo settings.
9. **Start it:**
   ```
   cd ~/Developer/porch
   claude
   /loop run the Outro loop on R1
   ```

**Later, one release at a time** (nothing here blocks R1 or any local build):

| Before | The owner sets up |
|---|---|
| The payment check, before R6 | A Stripe account and a $29 Payment Link |
| R2 opens to the public | Vercel Pro; a Neon paid plan (free keeps 6 hours of history); Resend with the domain's DNS records; a Google Cloud project with a Web Risk key; a support address people can write to; the DMCA agent registration; terms and privacy read by a lawyer |
| R6 opens | Stripe live keys, webhook and settings (3-week retries, receipts on); a Vercel API token for domains; the tax answer |
| R5 opens | The data-processing terms |

## 7. Risks and how they're handled

| Risk | Handling |
|---|---|
| A long run fills the context | State lives in GitHub; every step is resumable from the board |
| The loop grades itself too kindly | Fresh QA agents; tests written before code; CI on a clean machine; the owner approves each release |
| A test is edited to pass | Forbidden by the rules; review checks test diffs; a changed criterion changes `SPEC.md` first |
| A production mistake | Only `master` deploys, only after approval; Vercel's instant rollback |
| Secrets leak | Env vars only; `.env*` git-ignored; review checks every diff for secrets |
| Costs | Free at one owner's traffic. Once sign-up opens, Vercel Pro ($20 a month) alone needs about nine paying creators; Resend's free plan sends 100 emails a day, Web Risk's first 100,000 checks a month are free. Re-check at each release |
| Nobody pays | The gate comes before R2 is built, and the payment check before R6 |
| Phishing and spam pages | Every address is checked before it shows, one bad part is held at once while the page stays up, anyone can report a page (`docs/app/requirements.md`, SAFE) |
| Someone else's domain or handle | Ownership proved by a DNS record and re-checked daily; reserved and held names; handles are never handed to someone else (DOM, HAN) |
| A server that fetches users' addresses | One guarded fetcher, used only by link checks (CHK) |
| Law we got wrong | Each legal rule links its source and is marked "lawyer" (`docs/app/requirements.md` §5) |
| Linktree look-alike | Outro's own name, look and copy; no Linktree branding or wording; its name appears only to say where an import comes from |
