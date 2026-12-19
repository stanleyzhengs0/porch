# Run log

One line per step, newest last: `date time · item · step · outcome`.

2026-12-18 22:30 · P-1 · build · page, config, porch light (4 unit tests), share, share card
2026-12-18 22:30 · P-1 · check · 42 Playwright checks passed; Lighthouse ≥ 95 everywhere; link labels and favicon fixed, re-check pending
2026-12-18 23:05 · P-2 · plan · 3 tickets (count, rules, /stats); storage stubbed as local SQLite
2026-12-18 23:12 · P-2.2 · build · device, bots, referrer host, hit check, summary; 6 tests pass
2026-12-18 23:58 · P-1 · check · after the move out of iCloud: label and favicon fixes pass; Lighthouse / mobile 97/100/100/100, desktop 100s
2026-12-18 23:58 · P-2.1, P-2.3 · build · beacon, /api/hit, SQLite store, /stats behind a password
2026-12-18 23:58 · P-2 · check · 10 unit tests, types, build, 62 Playwright checks pass; Lighthouse /stats 98-100 except SEO 60 (noindex) — asked the owner
2026-12-18 23:59 · P-2 · QA · started (agent "QA: P-2")
2026-12-18 23:59 · P-2 · review · started (agent "review: P-2")
2026-12-19 00:12 · P-2 · QA · FAIL 4/6 (spec proof, corner shapes, phone targets, words, Linktree read); P-1 re-check passes but for shot-only proof → back to build
2026-12-19 00:20 · P-2 · review · 2 must-fix (DST day list, /stats slow at 10k views), 6 should-fix (weak e2e assert, right-click counted, password parsing, gate in page too, body size, bot control), 2 nice → back to build
2026-12-19 00:48 · P-2 · build · QA's 10 and review's 10 fixed: calendar days across DST, one formatter (10k views < 300 ms), tested owner check in proxy and page, 2 KB body cap, middle-click only, iPadOS touch, named sources, one-column layout
2026-12-19 00:48 · P-2 · check · 21 unit tests, types, build, 75 Playwright checks pass; gate holds on /stats, /stats/, /stats.rsc, /stats/x, RSC header
2026-12-19 00:49 · P-2 · QA · round 2 started (fresh agent "QA: P-2 round 2"); review · re-check started ("review: P-2")
2026-12-19 00:58 · P-2 · review · re-check PASS: 9 fixed, 1 partly (chunked body, now a shortcut); new: google.* look-alikes → fixed test-first
2026-12-19 01:05 · P-2 · QA · round 2 PASS 6/6 (P-1 re-check 6/6); 10 polish items, incl. the missing axe gate → fixing before merge
2026-12-19 01:15 · P-2 · land · merged to master; 21 unit + 87 e2e (axe on both pages) pass. Loop stopped: P-3 needs the owner's GitHub OAuth app
2026-12-19 01:30 · board · build · tracker: epics (phases), stories (P-n), subtasks; npm run board; replaces STATUS.md's table
2026-12-19 01:55 · loop · setup · requirements agent, evals first, self-check, QA, review, acceptance briefs (docs/agents.md); npm run gates incl. Lighthouse; permissions allowlist; local-build decisions in SPEC.md; gates green
2026-12-19 02:20 · plan · write · docs/plan.md: releases R1–R6, SaaS-shaped R1, GitHub Projects, CI, the loop, the owner's setup list
2026-12-19 10:45 · setup · CI · first run on GitHub green: 21 unit, 87 e2e, Lighthouse 96-100; master protected (gates required)
2026-12-19 11:20 · setup · tracker · moved to GitHub: project 3, issues #1–#15; from here the history is on the issues
