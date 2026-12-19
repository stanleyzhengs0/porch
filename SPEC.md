# Porch — spec

Porch is Stanley's own link-in-bio page: the one link in every social bio, opening a page with his other
places. Modelled on Linktree's free page and its paid features, for one owner only. This file is the
product requirement the AI team builds against; each backlog item below becomes GitHub Issues.

## Decisions

| Decision | Choice |
|---|---|
| Who | One owner (Stanley). No sign-up, no other users. Keep the data model clean, build nothing for many. |
| Look | The web portfolio's (`~/Desktop/web_portfolio`): paper ground, Geist, the Polaroid with two blue dots and the red signature. The approved mock in `mocks/` is the reference QA checks against. |
| Stack | Next.js 16, React 19, TypeScript, plain CSS, as the portfolio. |
| Runs | Locally first. Vercel URL, custom domain and database are stubbed until their items. |
| Later storage | Neon Postgres via the Vercel Marketplace; owner login with GitHub, his account only. Not installed until an item needs it. |
| Not planned | Commerce, tips, payments, affiliate shop, multiple admins, billing. |
| Local build (2026-12-19) | Every item is built and finished locally with stand-ins: the /stats password guards the editor too (P-3), SQLite is the database, P-7's confirmation email is written to `data/outbox/` instead of sent, P-9 ends deploy-ready (config and a step-by-step guide) but nothing goes live. |
| Where the spec is silent | Do what Linktree does, and say so in the commit. Don't ask the owner. |
| Design | New screens stay in the portfolio's family (the mock's tokens, pills and circles); the QA agent grades them; the owner reviews the finished app once, at the end. |
| SEO gate | Lighthouse SEO ≥ 95 applies to public pages only; private ones (/stats, the editor) are noindex on purpose. |
| Copy | Draft bio, link lines and stub handles stay; the final report lists what to swap. |

## Day one: the page (P-1)

What a visitor sees, on a phone first (nearly every visit comes from an in-app browser):

1. **The Polaroid**: his portrait in the portfolio's frame, the two blue dots, his signature.
2. **Name and one line**: "Stanley Zheng" and a short bio (draft; the owner approves).
3. **The porch light** (the one live thing): "Porch light's on · 9:42 pm for me" while it's 7 am–11 pm in his
   time zone, "off" otherwise. Plain text without script.
4. **Three links**, one row each, the whole row tappable (≥ 56pt tall): YouTube, TikTok, Instagram, each with
   its mark, name, handle and what's there. They open the platform (new tab on desktop).
5. **Share**: a button that opens the system share sheet (Web Share API), else copies the link and says
   "Link copied".

Acceptance:
- Content from one config file (`links`, `name`, `bio`, `portrait`, `timeZone`); adding a link is one entry.
- Follows the system's light or dark mode.
- 390, 768 and 1440 px wide with no overflow; the links above the fold on a 390×844 phone.
- Real links and buttons, visible focus, alt text, every row labelled for VoiceOver; Lighthouse ≥ 95 in all four.
- Title, description and an Open Graph / Twitter card image so the link previews well when pasted.
- Motion: one entrance (Polaroid, then the dots, then the rows staggered); nothing under `prefers-reduced-motion`.

Stubbed for now: TikTok and Instagram handles (`@stanley_zheng` placeholders), the public URL.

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
