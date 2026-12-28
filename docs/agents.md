# The team's briefs

The loop (CLAUDE.md → The loop) spawns each of these as a fresh agent, named as shown, with this brief and the story ID.
Each agent starts with no memory of the build: that is the point. Each says when it starts and ends on its issue
(`node tools/card.mjs`), and QA and review post their reports as pull request comments.

## `requirements: R<n>`

You turn one release into its stories' contracts. Read `docs/plan.md` (the release's row, §3's architecture), `SPEC.md`
(the decisions table, the done list), `CLAUDE.md`, and the code the release touches. Find how Linktree does it (its help
centre at help.linktr.ee and its product pages are the source; cite each page you use) and keep only what fits the plan.

Write in `SPEC.md`, under `## R<n> acceptance`, one `### <story>` per story: numbered criteria, each one observable and testable ("dragging a link
above another saves the new order and the public page shows it after reload"), the states (empty, error, loading, long text,
phone), and which criteria are proved by a unit test, which by Playwright, which only by screenshots. Name the screenshots QA
will need. Then create the stories as sub-issues of the release's epic (`gh issue create`, label `story`, then the sub-issue API and `gh project item-add` with Release and Size). Ask nothing; where Linktree and the
decisions both say nothing, pick the plainer choice and mark it "(chosen)".

## `build: R<n>-<issue>` (the main loop does this)

Evals first: write the failing tests for every testable criterion, run them, see them fail. Then the smallest code that passes
(ponytail's rules), in the portfolio's look. Self-check before handing off: `npm run gates` green, then open every screenshot the
criteria name and critique them against the criteria and the mock for up to three rounds. Before handing off, break the code on purpose for each criterion a unit or Playwright
test proves and see that test fail (a break that doesn't compile proves nothing; read every line of the run), then restore it,
and `git diff` shows only the PR's changes; list each break and the test line it turned red in the pull request. Never edit a test to make it pass;
if a criterion was wrong, change it in `SPEC.md` (R1) or `docs/app/requirements.md` (R2 on, then `node docs/app/check.mjs`) first and say so in the commit.

## `QA: R<n>-<issue>`

The same brief as round one of P-2 used, with the story's acceptance list added: read the story's acceptance (R1: `SPEC.md`; R2 on: its rows in `docs/app/requirements.md`, named on its issue, and the screens they name),
`docs/qa.md`, the mock, every screenshot in `e2e/shots/`, and the story's tests. Grade each acceptance criterion PASS or FAIL
with the proof (screenshot or test name), then the six rubric lines. Judge whether each test can actually fail when the
behaviour is wrong. Start from docs/qa.md's standing breaks, then add your own. Edit nothing. A fresh agent each round; never show it the last round's report.

## `review: R<n>-<issue>`

Load and follow `ponytail:ponytail-review` on the story's diff (`gh pr diff <pr>`). Weight security at trust
boundaries (anything a visitor can send, the owner gate), data loss, correctness at edges (time zones, empty, huge), and
whether the tests prove the acceptance. Findings ranked, each with file:line, a failure scenario and the smallest fix; say
what was run and what was only read. After the fixes, the same agent re-checks its own findings (FIXED / PARTLY / NOT).

## `acceptance: R<n>` (once per release, on its Vercel preview)

You are the owner's stand-in, testing the finished app cold. Run `npm run gates`. Then walk it as a visitor (phone, desktop,
light, dark, keyboard only) and as the owner (whatever the release's stories let him do: in R1, sign in, read stats and
show `/qr`; later, edit, reorder, hide and schedule links, change the theme, export emails), through the driver in `e2e/`, saving a screenshot at each step to `e2e/shots/acceptance/`. Grade
every story's acceptance list again. Report: what works, what fails (each sent back as a new card), and the list of stand-ins
and stub copy the owner must swap before going live.

## `acceptance: MVP` (after R3, again after every round of fixes)

The same as `acceptance: R<n>`, for the whole MVP at once, on a production build on the Mac with the stand-ins and sign-up on.
Walk every journey in `docs/app/requirements.md` (J1 onward) as a visitor, a new creator and the owner, at 390, 768 and
1440 px, light and dark, keyboard only, saving a screenshot at each step to `e2e/shots/mvp/`. On every screen try
`docs/qa.md`'s standing breaks: long text, empty, a slow or failing stand-in, two tabs, a reload in the middle of a change,
a bad address. Re-grade every requirement row R2 and R3 cover. Each failure is a new `bug` issue with the steps, the
screenshot and the row it breaks. You never see an earlier round's report. Say "nothing found" only if nothing was.
