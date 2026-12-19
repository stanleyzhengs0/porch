# Porch

Stanley's own link-in-bio page, modelled on Linktree for one owner. Next.js 16, React 19, TypeScript, plain CSS.

**The product requirements are [`SPEC.md`](SPEC.md)**: the page, the backlog (P-n) with each item's done-when, and the gates.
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
| `e2e/page.spec.ts` | Playwright at phone, tablet, desktop × light, dark; saves `e2e/shots/` for QA |

## Commands

- `npm run check` — every automatic gate: unit tests, types, build, Playwright. Must pass before a commit.
- `npm test` — unit tests (`node --test`, no framework). `npm run e2e` — Playwright on the built app.
- `npm run lighthouse` is not a script yet: run Lighthouse on `next start` (mobile and `--preset=desktop`), every category ≥ 95.

## The loop (how the team works)

One story at a time, the next `To do` card on the board ([`tracker/board.json`](tracker/board.json); epic = phase, story = P-n, subtask = P-n.m):

1. **Plan**: read the story in `SPEC.md`; add its subtasks to its card (small, each one testable); move it to `In progress`.
2. **Build**: on a branch `P-n-<slug>`, ponytail's rules (smallest complete change), test first where there is logic.
3. **Check**: `npm run check`, then Lighthouse ≥ 95.
4. **QA** (card to `In QA`): a fresh agent, given only `SPEC.md`, the mock and `e2e/shots/`, grades the screenshots with [`docs/qa.md`](docs/qa.md). Any fail goes back to step 2.
5. **Review** (card to `In review`): ponytail-review and code-review on the branch; fix what they find.
6. **Land**: merge to `master` locally, the card to `Done` in the same commit. Production deploys wait for the owner.

Move the card at every step and run `node tracker/board.mjs` (the owner's view: `npm run board`). A story waiting on the owner gets `"blocked": "<what they must do>"`.

**Show progress.** Every agent, the QA agent and reviewers included, appends one line to [`docs/run-log.md`](docs/run-log.md)
as it starts and ends each step: `2026-12-19 02:14 · P-2 · QA · FAIL: dark shot, stats chart unreadable`. The owner reads
this to follow a run; never batch it up to the end. Name each spawned agent for its job (`QA: P-2`, `build: P-2 ticket 3`).

Stop and tell the owner (push notification, and `blocked` on the card) when: the backlog is done; five items have landed this run;
an item fails QA or the gates twice; or it needs a decision only the owner can make (a real handle, a domain, money, an account).

## Rules

- Never edit a test or a gate to make it pass. "Done" means `npm run check` passed and QA graded it; say which.
- Commits: no co-author or Claude attribution lines.
- Secrets in `.env.local` only, never committed. No third-party trackers: analytics stay first-party, no cookies.
- Every change works at 390, 768 and 1440 px, light and dark, with VoiceOver and the keyboard.
