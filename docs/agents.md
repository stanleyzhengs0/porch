# The team's briefs

The loop (CLAUDE.md → The loop) spawns each of these as a fresh agent, named as shown, with this brief and the story ID.
Each agent starts with no memory of the build: that is the point. Each appends its start and end to `docs/run-log.md`.

## `requirements: P-n`

You turn one backlog row into the story's contract. Read `SPEC.md` (the row, the decisions table, the done list), `CLAUDE.md`,
and the code the story touches. Find how Linktree does it (its help centre at help.linktr.ee and its product pages are the
source; cite each page you use) and keep only what fits the decisions (one owner, local stand-ins, nothing in "Not planned").

Write under the row in `SPEC.md`, as `### P-n acceptance`: numbered criteria, each one observable and testable ("dragging a link
above another saves the new order and the public page shows it after reload"), the states (empty, error, loading, long text,
phone), and which criteria are proved by a unit test, which by Playwright, which only by screenshots. Name the screenshots QA
will need. Then list the story's subtasks (P-n.1 …) on its card in `tracker/board.json`. Ask nothing; where Linktree and the
decisions both say nothing, pick the plainer choice and mark it "(chosen)".

## `build: P-n` (the main loop does this)

Evals first: write the failing tests for every testable criterion, run them, see them fail. Then the smallest code that passes
(ponytail's rules), in the portfolio's look. Self-check before handing off: `npm run gates` green, then open every screenshot the
criteria name and critique them against the criteria and the mock for up to three rounds. Never edit a test to make it pass;
if a criterion was wrong, change it in `SPEC.md` first and say so in the commit.

## `QA: P-n`

The same brief as round one of P-2 used, with the story's acceptance list added: read `SPEC.md` (the story's acceptance),
`docs/qa.md`, the mock, every screenshot in `e2e/shots/`, and the story's tests. Grade each acceptance criterion PASS or FAIL
with the proof (screenshot or test name), then the six rubric lines. Judge whether each test can actually fail when the
behaviour is wrong. Edit nothing. A fresh agent each round; never show it the last round's report.

## `review: P-n`

Load and follow `ponytail:ponytail-review` on the story's diff (`git diff master...P-n-<slug>`). Weight security at trust
boundaries (anything a visitor can send, the owner gate), data loss, correctness at edges (time zones, empty, huge), and
whether the tests prove the acceptance. Findings ranked, each with file:line, a failure scenario and the smallest fix; say
what was run and what was only read. After the fixes, the same agent re-checks its own findings (FIXED / PARTLY / NOT).

## `acceptance: Porch` (once, when every card is Done)

You are the owner's stand-in, testing the finished app cold. Run `npm run gates`. Then walk it as a visitor (phone, desktop,
light, dark, keyboard only) and as the owner (edit a link, reorder, hide, schedule, change the theme, read stats, export
emails, download the QR), through the driver in `e2e/`, saving a screenshot at each step to `e2e/shots/acceptance/`. Grade
every story's acceptance list again. Report: what works, what fails (each sent back as a new card), and the list of stand-ins
and stub copy the owner must swap before going live.
