# The stories, in order

Each is one pull request. **Needs** is what must be merged first. **Covers** lists the requirement IDs from
[requirements.md](requirements.md) it must prove; every ID is in exactly one story (`node docs/app/check.mjs`).
At a release's start its stories become GitHub issues, as `docs/agents.md` says; until then the ids here (`R2.1`) name them.
R1's stories are in `SPEC.md` and don't change. #32 (the click lookup) lands inside R2.1; #13 (the QR page) may ship first for the owner alone, and R2.12 then grows it.

**Checks that grow.** Some requirements speak of every screen or every email (SYS-1, SYS-3, SYS-4, SYS-5, SYS-9, MAIL-1, PAGE-1, PAGE-3). The story that covers one
writes the test as a list; each later story adds its screen, table, key or email to that list, and the test fails if it forgets.

The motion rows a story adds (M1 to M13) are in [motion.md](motion.md) and are proved in that story.

## Gate: would anyone switch?

The owner's, not a story (plan §2). It runs alongside R2 and R3 (the owner, 2026-12-28): its answers can change R3's words before sign-up opens. No money is asked for until the payment check before R6, the last release (the owner, 2026-12-28).

## R2 Anyone can have a page

Starts now, alongside the gate and R1's owner steps (#23, #24). Built with sign-up closed.

### R2.1 Accounts own pages · L
Users tied to profiles, the page taken from the session, `handles`, `link_id`, the isolation test grown to match.
Needs: R1. Covers: SYS-1, SYS-2

### R2.2 Stand-ins and settings · M
`e2e/fakes.ts`, `PORCH_FAKES`, the new env checks and the production refusal, and `src/lib/brand.ts` with the name and address taken out of every screen.
Needs: R2.1. Covers: SYS-9, BRAND-1

### R2.3 The email sender · M
One file that sends, records and never repeats; bounces and the banner. Each later story adds its own emails.
Needs: R2.2. Covers: MAIL-1, MAIL-2, MAIL-3

### R2.4 Limits and safe headers · M
The limiter (each form uses it as it arrives) and every header.
Needs: R2.2. Covers: SYS-5

### R2.5 Handle rules · M
Characters, reserved, held, retired names; the race. No screen yet.
Needs: R2.1. Covers: HAN-1, HAN-2, HAN-3, HAN-4

### R2.6 Sign in with email · L
S3 to S6, E1, the closed state. Until R2.11, `/admin` goes to the stats page.
Needs: R2.3, R2.4. Covers: ACC-2, ACC-7, ACC-8, ACC-10

### R2.7 Every account's public page · L
`/{handle}`, S25, the beacon naming its page. The operator's page answers there as well as at `/`.
Needs: R2.5. Covers: PAGE-1, PAGE-2, PAGE-3, PAGE-5, STAT-1

### R2.8 Claim a handle · M
S7: from an email link to a page of your own.
Needs: R2.6, R2.7. Covers: ACC-1, HAN-8

### R2.9 Sign in with GitHub · M
And S7's email step for accounts without a confirmed one.
Needs: R2.8. Covers: ACC-3, ACC-4, ACC-5, ACC-6

### R2.10 Link addresses · S
The one check for an address, used when saving and when showing; platforms by host.
Needs: R2.1. Covers: URL-1, PAGE-4, EDIT-7

### R2.11 The editor: links · L
S8 and S9 without scheduling, S24; the admin frame and navigation; offline and failed saves. M3, M7 to M11.
Needs: R2.9, R2.10. Covers: SYS-3, SYS-4, EDIT-1, EDIT-3, EDIT-4, EDIT-8

### R2.12 Share and the QR code · M
S11, S12, `/{handle}/qr`, `/qr`.
Needs: R2.11. Covers: SHARE-1, SHARE-3, SHARE-4, SHARE-5

### R2.13 The editor: order and headings · M
M5, M6.
Needs: R2.11. Covers: EDIT-2, EDIT-9

### R2.14 Profile and photo · L
S10, `images`.
Needs: R2.11. Covers: EDIT-6, PAGE-6

### R2.15 Live preview · M
Needs: R2.14. Covers: EDIT-5

### R2.16 Your look: the profile · M
S31's Profile part: the photo as a Polaroid or a circle, a sharp or soft circle edge, a background colour, a banner behind the photo; M12.
Needs: R2.15. Covers: LOOK-1, LOOK-3, LOOK-4, LOOK-6, LOOK-7

### R2.17 A link for each post · L
S29, "Posts" on S13. Free on every plan.
Needs: R2.11. Covers: POST-1, POST-3

### R2.18 Change your handle · M
S14, S15, old addresses.
Needs: R2.12. Covers: HAN-5, HAN-6, SHARE-2

### R2.19 Change your email · M
S16, E2, E3.
Needs: R2.18. Covers: ACC-9

### R2.20 Download everything · L
Needs: R2.14, R2.17. Covers: DATA-1, DATA-3

### R2.21 Delete an account · M
S17, E17, names never reused.
Needs: R2.18, R2.20. Covers: DATA-4, HAN-7

### R2.22 The daily job · M
One route, `CRON_SECRET`, each task on its own; what gets thrown away and when.
Needs: R2.21. Covers: SYS-7, SYS-8

### R2.23 Dangerous addresses · L
Web Risk on saving and weekly; `notices`; holds; E4.
Needs: R2.22. Covers: SAFE-1, SAFE-2, SAFE-3

### R2.24 Report a page, and the desk · L
S19, S20, S21 (hold, lift, give a held name), E18, E19. The last form that needs a limit.
Needs: R2.23. Covers: SAFE-9, OPS-1, OPS-3, OPS-5, SYS-6

### R2.25 Warning, pause, appeal · L
S18, S2's paused screen, S21's other actions, E5 to E7.
Needs: R2.24. Covers: OPS-2, SAFE-4, SAFE-5, SAFE-6, SAFE-7, SAFE-8, DATA-2

### R2.26 Terms, rules and privacy · M
S22, S23, drafted for the lawyer, and the public page's footer that leads to them.
Needs: R2.25. Covers: PAGE-7, LAW-1, LAW-2, LAW-5

### R2.27 Your look: the links · M
S31's Links part and S9's own colour for one link: shape, fill, colour, app icons.
Needs: R2.16. Covers: LOOK-2, LOOK-5

## R3 Analytics

The main selling point (the owner, 2026-12-28). Visits and post links are counted from R2, so these screens open with a history. Nothing here is behind a plan.

### R3.1 Stats for every account · S
S13: the totals, views by day, links and devices, for every account.
Needs: R2.27. Covers: STAT-2, STAT-5

### R3.2 Stats by post · M
S13's "Posts", right under the totals.
Needs: R3.1. Covers: POST-2, POST-4, POST-5

### R3.3 Where they came from · M
Which app, where they came from, devices, and 12 months, for every page.
Needs: R3.1. Covers: STAT-3, STAT-4

### R3.4 Home, and the switch that opens Outro · M
S1 and `PORCH_OPEN`. Merged switched off; turning it on is the owner's step. The owner's bios already point at `/stanleyzheng`, the page's canonical address since R1.
Needs: R3.3. Covers: HOME-1, HOME-2, HOME-3

## R4 Easy to switch, easy to keep

### R4.1 Scheduled links · M
Needs: R3.4. Covers: TIME-1, TIME-2

### R4.2 The guarded fetcher · M
Needs: R3.4. Covers: CHK-1, CHK-2

### R4.3 Broken-link alerts · M
E14.
Needs: R4.2. Covers: CHK-3, CHK-4

### R4.4 Bring your links from Linktree · L
S32.
Needs: R3.4. Covers: IMP-1, IMP-2, IMP-3, IMP-4

## R5 Grow

### R5.1 A video on the page · M
S33, M13.
Needs: R4.4. Covers: VID-1, VID-2

### R5.2 The email form · L
S2's form, S35, E16, what was agreed.
Needs: R4.4. Covers: SIGN-1, SIGN-2, SIGN-3, MAIL-4

### R5.3 The list, the CSV and leaving · M
S34, S36.
Needs: R5.2. Covers: SIGN-4, SIGN-5, LAW-4

## R6 Pricing, last

The owner, 2026-12-28: pricing and payment come at the very end. These stories are kept as written for then; the owner decides the plan first, and the payment check runs before R6.1.

### R6.1 Who is paid · M
`subscriptions` and the one rule. The operator's own page gets a given plan.
Needs: R5.3. Covers: PLAN-1

### R6.2 Pay · L
S26, S27, E9, Stripe's messages.
Needs: R6.1. Covers: PLAN-2, PLAN-3, PLAN-4

### R6.3 Cancel, and money back · M
S28, E10, E13.
Needs: R6.2. Covers: PLAN-6, PLAN-7

### R6.4 Reminders · S
E8.
Needs: R6.3. Covers: PLAN-5

### R6.5 Failed and disputed payments · M
E11.
Needs: R6.3. Covers: PLAN-8, PLAN-9

### R6.6 Connect a domain · L
S30 up to "Working", E15.
Needs: R6.1. Covers: DOM-1, DOM-2, DOM-3, DOM-7

### R6.7 Serve a domain · M
Needs: R6.6. Covers: DOM-5, DOM-6

### R6.8 Watch and disconnect a domain · M
Needs: R6.7. Covers: DOM-4, DOM-8

### R6.9 When a plan ends, a page is paused, or an account goes · M
E12, plans given by the operator, the logo, a domain that sends people on, Stripe and Vercel clean-up.
Needs: R6.5, R6.8. Covers: OPS-4, PLAN-10, PLAN-11, PLAN-12, DATA-5

### R6.10 Ready to take money · S
The lawyer's and accountant's answers put in the words; the sandbox pass in local-proof.md.
Needs: R6.4, R6.9. Covers: LAW-3
