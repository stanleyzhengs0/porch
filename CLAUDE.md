# Porch

Stanley's own link-in-bio page, modelled on Linktree for one owner. Next.js 16, React 19, TypeScript, plain CSS.

**The plan is [`docs/plan.md`](docs/plan.md)** (releases, architecture, the loop). **The product requirements are [`SPEC.md`](SPEC.md)**: the page, the backlog (P-n) with each item's done-when, and the gates.
Don't ask the owner for requirements the spec answers; where it is silent, do what Linktree does, and say so in the PR.
**The look is [`mocks/a/index.html`](mocks/a/index.html)**, in the portfolio's style; nothing ships that drifts from it.

## Code map

| File | Owns |
|---|---|
| `src/config/porch.ts` | everything the page shows: name, bio, portrait, time zone, links |
| `src/app/page.tsx` | the page: Polaroid, name, bio, porch light, the links |
| `src/app/globals.css` | every style, ported from the mock (tokens, light and dark) |
| `src/app/layout.tsx` | fonts, metadata, the entrance |
| `src/app/opengraph-image.tsx` | the share card (`twitter-image.tsx` re-exports it) |
| `src/lib/porch-light.ts` | the porch light's rule (tested in `porch-light.test.ts`) |
| `src/components/` | `Share`, `PorchLight` (client), the platform `marks` |
| `src/lib/stats.ts`, `store.ts`, `owner.ts` | P-2's rules (tested), the SQLite stand-in (`addHit`/`readHits`), the owner check (tested) |
| `src/app/api/hit/route.ts`, `src/app/stats/page.tsx`, `src/proxy.ts` | the beacon's endpoint, the stats page, the owner gate |
| `e2e/*.spec.ts` | Playwright at phone, tablet, desktop × light, dark (axe in `a11y.spec.ts`); saves `e2e/shots/` for QA |
| `tools/lighthouse.mjs` | the Lighthouse gate and its list of pages |
| `tracker/` | the board: `board.json` (the agents edit it), `board.mjs` renders `board.html` |
| `docs/agents.md`, `docs/qa.md`, `docs/run-log.md` | each agent's brief, QA's rubric, the step-by-step history |

## Commands

- `npm run gates` — everything a story must pass: `npm run check` (board, unit tests, types, build, Playwright with axe), then `npm run lighthouse`.
- `npm run check` — the fast gates, before every commit.
- `npm test` — unit tests (`node --test`, no framework). `npm run e2e` — Playwright on the built app.
- `npm run lighthouse` — ≥ 95 on every page in `tools/lighthouse.mjs`, mobile and desktop; SEO on public pages. Add each new page there.

## The loop (how the team works)

The owner starts it once, from a session in this folder: `/loop run the Porch loop on the next card`. Each round takes the next
`To do` card on the board ([`tracker/board.json`](tracker/board.json); epic = phase, story = P-n, subtask = P-n.m) and runs
it to Done. The briefs for every agent are in [`docs/agents.md`](docs/agents.md).

1. **Requirements**: spawn `requirements: P-n`. It writes the story's numbered acceptance criteria into `SPEC.md` and its
   subtasks onto the card. Card to `In progress`.
2. **Build**, on a branch `P-n-<slug>`: the failing tests first, one per testable criterion; then the code; then self-check
   (`npm run gates` green, the screenshots critiqued against the criteria, up to three rounds).
3. **QA and review**, in parallel (card to `In QA`): spawn `QA: P-n` and `review: P-n`. Any QA FAIL or must-fix finding goes
   back to step 2; then a fresh QA agent and the same reviewer's re-check. Card to `In review` while fixes are checked.
4. **Land**: merge to `master` (never push), card to `Done`, a line in the run log, in one commit.
5. **Next card.** When every card is Done, spawn `acceptance: Porch`; anything it fails becomes a new card and the loop goes on.

**Show progress.** Every agent appends one line to [`docs/run-log.md`](docs/run-log.md) as it starts and ends each step:
`2026-12-19 02:14 · P-4 · QA · FAIL: dark shot, accent unreadable`. Move the card at every step and run `node tracker/board.mjs`
(the owner's view: `npm run board`). Name each agent for its job, as in `docs/agents.md`.

**Stop and tell the owner** (a push notification, and `"blocked": "<what they must do>"` on the card) only when: the board and
acceptance are done; a story fails QA or review twice in a row; or it truly needs the owner (money, an account, a real handle).
Everything else is decided by `SPEC.md`'s decisions table: where it is silent, do what Linktree does and say so in the commit.

## Rules

- Never edit a test or a gate to make it pass. "Done" means `npm run check` passed and QA graded it; say which.
- Commits: no co-author or Claude attribution lines.
- Secrets in `.env.local` only, never committed. No third-party trackers: analytics stay first-party, no cookies.
- Every change works at 390, 768 and 1440 px, light and dark, with VoiceOver and the keyboard.
