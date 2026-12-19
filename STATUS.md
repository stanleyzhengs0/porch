# Status

The loop's queue (see `CLAUDE.md` → The loop). One row per backlog item from `SPEC.md`; tickets go under their item.

| ID | Item | State | Note |
|---|---|---|---|
| P-1 | The page | done | 2026-12-18: unit tests, types, build, 42 Playwright checks; Lighthouse mobile 97/100/96/100, desktop 100/100/96/100 |
| P-2 | Analytics | doing | storage stubbed as local SQLite (`node:sqlite`) behind `addHit`/`readHits`; Neon at deploy |
| P-2.1 | ↳ count a view and each link click (beacon, no cookies, bots skipped, input checked) | todo | |
| P-2.2 | ↳ the rules: device from the user agent, referrer's host, the summary per link over 7/30 days (tested) | todo | |
| P-2.3 | ↳ `/stats`: views, clicks and CTR per link, referrers, devices, 7/30 days; behind a password | todo | |
| P-3 | Editor | todo | needs GitHub login: owner sets up the OAuth app |
| P-4 | Themes | todo | |
| P-5 | Scheduled and toggled links | todo | |
| P-6 | QR code | todo | |
| P-7 | Email signup | todo | |
| P-8 | Embeds | todo | |
| P-9 | Custom domain | todo | owner buys the domain |

## Waiting on the owner

- TikTok and Instagram handles (stubbed as `@stanley_zheng` in `src/config/porch.ts`).
- The bio and each link's line (drafts in `src/config/porch.ts`).
