# Competitor reviews: ratings, praise, complaints

Companion to `competitors.md` (features and prices). This file covers only what users say. Every number was fetched on **2026-12-28**. Nothing comes from memory.

How the data was gathered:
- **App Store:** the star rating and count come from Apple's lookup API. Review text comes from Apple's public review feed (`https://itunes.apple.com/us/rss/customerreviews/page=N/id=<ID>/sortby=mostrecent/json`): up to 500 of the newest US written reviews per app.
- **Google Play:** the rating and count are read from the listing page. Review text is the 300 newest English US reviews.
- **Trustpilot and Product Hunt:** pages read with a fetcher.
- **Theme counts:** keyword tallies over the review text, so treat them as rough. "Pattern" means the theme recurs across many reviews or several sources. "Single" means one review.

**Blocked:** G2 and Capterra (403), Reddit (every reddit.com domain refused by the fetcher; search found no threads to open), and the lnk.bio and bio.link pricing pages (Cloudflare). See Limits.

## Summary

1. **The headline star ratings hide what written reviews say.** Linktree's App Store rating is 4.81 from 64,034 ratings, yet **56% of its 154 written US reviews in 2026 are 1-2 stars**. Beacons is 91% (20/22) and Later 70%. The stars come mostly from prompted, text-free ratings; the written reviews are where the complaints are.
2. **Reliability is the #1 complaint across the category, ahead of price.** Crashes, frozen or white screens, can't add or reorder a link, can't log in. It tops Linktree's negative App Store reviews (59/238), Later's (111/342) and Beacons' Play reviews (login 45/153).
3. **Billing traps are the #2 complaint**: trial auto-converts, renewal without warning, refusal to refund, cancellation that fails. Linktree Trustpilot 1-star: 11/20. Later Trustpilot: the main theme. Stan and Beacons both have it.
4. **No human support makes every other problem worse.** "AI chatbot", "escalation loop" and "no reply" recur at Linktree, Beacons, Stan, Later and Campsite.
5. **Bans and moderation with no explanation**: Linktree (knives, "sensitive" flags, politics), Carrd (4-5 of 19 one-star reviews are unexplained takedowns), Lnk.Bio (a YouTube link triggered a block).
6. **Paywalling the look is resented.** "You have to pay to put a solid color background?" (Linktree). A design was replaced and paying was the only way to get it back (Linktree, App Store and Trustpilot, Dec 2026). Milkshake's top-praised line is "Free that's ACTUALLY free".
7. **Why people switch:** from Linktree for **looks and free customization**. 34 Milkshake reviews mention Linktree, almost all about design. To Lnk.Bio for **one-time pricing**. Away from Beacons and Stan because of **bugs, payouts and support**.
8. **Stan is the paid outlier that is loved.** 4.87 from 14,251 ratings, Trustpilot 4.6 from 2,252. It is praised for being simple to sell with; its complaints are held payouts and slow support.
9. **Nobody asks for per-post attribution.** Across about 3,500 reviews, no one asks "which post sent my visitors". Analytics barely shows up at all, either as praise or as complaint. Porch's main selling point is **untested by this evidence**, not refuted by it.
10. **Openings for Porch:** an editor that does not break, honest billing (no trial that auto-charges, refunds within a fixed window), a free look that is not held hostage, a published moderation and appeal path, and a human answering support. These are cheap to do and they are exactly what users punish competitors for.

## 1. Ratings

| Product | App Store (count) | Google Play (count) | Trustpilot (count) | G2 / Capterra / other | Seen | Sources |
|---|---|---|---|---|---|---|
| Linktree | **4.81** (64,034) | **4.64** (65,361; 1M+ installs) | **4.0** (7,192; 78% 5★, 9% 1★) | G2/Capterra blocked. Product Hunt 4.6 (24) | 2026-12-28 | [AS](https://apps.apple.com/us/app/id1593515263) · [GP](https://play.google.com/store/apps/details?id=ee.linktr.admin) · [TP](https://www.trustpilot.com/review/linktr.ee) · [PH](https://www.producthunt.com/products/linktree/reviews) |
| Beacons | **3.13** (105) | **3.48** (1,670; 500K+) | **1.9** (43; 77% 1★; unclaimed) | PH 5.0 (11) | 2026-12-28 | [AS](https://apps.apple.com/us/app/id6444589346) · [GP](https://play.google.com/store/apps/details?id=ai.beacons.beacons) · [TP](https://www.trustpilot.com/review/beacons.ai) · [PH](https://www.producthunt.com/products/beacons/reviews) |
| Stan | **4.87** (14,251) | No creator app found (com.getstan is an unrelated "STAN" app) | **4.6** (2,252; 696 in last 12 mo; 90% 5★) | — | 2026-12-28 | [AS](https://apps.apple.com/us/app/id6478343472) · [TP](https://www.trustpilot.com/review/stan.store) |
| Komi | No app found | No app found (com.sapply.komi is a campus app) | **2.5** (16; 3 in last 12 mo) | PH "KOMI" is an unrelated AI comic tool | 2026-12-28 | [TP](https://www.trustpilot.com/review/komi.io) |
| Milkshake | **4.89** (14,910) | **4.67** (29,909; 1M+) | 0 reviews (claimed profile) | — | 2026-12-28 | [AS](https://apps.apple.com/us/app/id1452719910) · [GP](https://play.google.com/store/apps/details?id=milkshake.website.builder) · [TP](https://www.trustpilot.com/review/milkshake.app) |
| Carrd | No app | No app | **3.1** (61; 56% 5★, 33% 1★) | PH 4.8 (24) | 2026-12-28 | [TP](https://www.trustpilot.com/review/carrd.co) · [PH](https://www.producthunt.com/products/carrd/reviews) |
| Later (whole app; Link in Bio is one feature) | **4.55** (2,562) | **3.64** (5,509; 1M+) | **1.4** (354; 40% 1★) | — | 2026-12-28 | [AS](https://apps.apple.com/us/app/id784907999) · [GP](https://play.google.com/store/apps/details?id=me.latergram.latergramme) · [TP](https://www.trustpilot.com/review/later.com) |
| Lnk.Bio | **4.69** (150) | **4.51** (1,173; 100K+) | **4.5** (69; 84% 5★) | — | 2026-12-28 | [AS](https://apps.apple.com/us/app/id1643246314) · [GP](https://play.google.com/store/apps/details?id=com.gimucco.lnkbio) · [TP](https://www.trustpilot.com/review/lnk.bio) |
| Bio.link | **4.57** (172) | **4.21** (2,105; 1M+) | **3.8** (32; 0 in last 12 mo) | — | 2026-12-28 | [AS](https://apps.apple.com/us/app/id1573294119) · [GP](https://play.google.com/store/apps/details?id=app.biolink) · [TP](https://www.trustpilot.com/review/bio.link) |
| Taplink | No official app in US/RU/BR stores | No official app found | 3.2 (**1** review, about an invalid certificate) | PH **5.0 (316)**, every snippet reads like marketing | 2026-12-28 | [TP](https://www.trustpilot.com/review/taplink.cc) · [PH](https://www.producthunt.com/products/taplink/reviews) |
| Hoo.be | No app | No app | No profile (404) | PH 404. Search found no user reviews anywhere | 2026-12-28 | [search notes](https://www.creatorstackclub.com/software/hoo-be/alternatives) (not opened) |
| Snipfeed, now Planoly | Planoly **4.71** (26,993) | Planoly **3.51** (21,943) | snipfeed.co 0 reviews; Planoly **2.9** (62; 63% 1★) | — | 2026-12-28 | [AS](https://apps.apple.com/us/app/id1014568284) · [GP](https://play.google.com/store/apps/details?id=com.planoly.android) · [TP](https://www.trustpilot.com/review/planoly.com) |
| Campsite.bio | No app | No app | **3.9** (13; 0 in last 12 mo) | PH 404 | 2026-12-28 | [TP](https://www.trustpilot.com/review/campsite.bio) |

### Written reviews only (the angry share)

From the review samples pulled. ≤2★ means 1-2 star reviews, as a share of 2026's written reviews.

| App | Store | Written reviews in 2026 | ≤2★ |
|---|---|---|---|
| Beacons | App Store | 22 | **91%** |
| Later | App Store | 10 | 70% |
| Linktree | App Store | 154 | **56%** |
| Beacons | Play | 81 | 53% |
| Linktree | Play (300 newest, Aug-Dec 2026) | 300 | 18% |
| Stan | App Store | 87 | 17% |
| Milkshake | App Store | 39 | **10%** |
| Milkshake | Play | 82 | 7% |

Lnk.Bio and Bio.link had almost no written reviews in 2026 (0-17), so their shares say little.

## 2. Per competitor

### Linktree
**Works**
- Simple, "everything in one place". This is the dominant 4-5★ theme: "ease" appears in 62 of 235 positive App Store reviews. Example: "It is so easy to update and I can turn links on and off easily" ([AS feed](https://itunes.apple.com/us/rss/customerreviews/id=1593515263/sortby=mostrecent/json)).
- QR code that stays the same when the page changes. Several reviews: "the QR code stays the same regardless of me editing my Linktree!"
- Trustpilot's recent 5★ reviews praise fast support, including its AI agent: "Instant refund and instant replies" ([TP](https://www.trustpilot.com/review/linktr.ee), 2026-12-27). Support reviews are mixed, not uniformly bad.

**Complaints**
- **App reliability (pattern).** 59 of 238 negative App Store reviews; it is also the top theme on Play.
  - "It just crashes when you try to add a link. Thats the whole point of the app" (AS, 2026-08-26).
  - "can't reorder my links, add new ones, NOTHIN!" (AS, 2026-07-29).
  - "After the latest update, the app will not open" ([GP](https://play.google.com/store/apps/details?id=ee.linktr.admin), 2026-12-08).
- **Billing and trials (pattern).** 16 App Store reviews; 11 of 20 visible Trustpilot 1★.
  - "It will immediately charge you if you download this app!!!" (AS, 2026-12-26).
  - "A billion dollar company just cant refund 200$ 5 days after an automatic renewal" ([TP 1★](https://www.trustpilot.com/review/linktr.ee?stars=1), 2026-11-20).
- **Upsell and paywall (pattern).**
  - "Constantly trying to upsell you even after you're on the 'pro' model" (AS, 2026-07-08).
  - "You have to pay to put a solid color background? Ridiculous." (AS, 2023-09-09).
  - A design was replaced and paying was the only way to restore it. App Store 2026-12-10: "SAID 'PAY US IF YOU WANT IT BACK'". The same story is on Trustpilot that day: "demanded payment if I want the non-disgusting design back". It is the same incident in both places, so it counts as one or two users, not a pattern. Whether it was a policy change is unverified.
- **Bans and moderation (pattern).** 14 App Store reviews, 2 of 20 Trustpilot 1★.
  - "Don't post a pocket knife or you will be banned" (AS, 2026-12-01).
  - Linktree's quoted reply on Trustpilot: "the decision is final, and we're unable to restore" (2026-10-20).
- **AI and terms backlash (cluster, mid-2026).** 8 App Store reviews.
  - "Say NO to slopware!" (AS, 2026-06-03).
  - The terms change is reported only by a competitor's blog ([Payhip](https://payhip.com/blog/linktree-alternatives/)). Linktree's own wording was not verified.
- **Support loops (pattern).** 34 negative App Store reviews, and 10 of 20 Trustpilot 1★. Example: "closing the ticket before it's fixed" (AS, 2026-06-05).
- **Affiliate commission payouts.** 6 reviews, for example: "I have yet to be paid from commissions earned in August" (AS, 2026-10-08).
- **Accessibility (repeat).** 6 reviews: VoiceOver users cannot use the app. "my screen reader isnt able to read anything on it" (AS, 2026-06-30).
- **Product Hunt.** "Linktree's vertical list feels limiting." ([PH](https://www.producthunt.com/products/linktree/reviews))

### Beacons
**Works**
- All-in-one: AI setup, media kit, store, email. "with the new AI tools, website creator, and the media kit… worth" (AS, 2025-12-01).
- More customizable than Linktree. This is a repeated theme in older (2023-24) reviews.

**Complaints**
- **Can't sign up or log in (dominant pattern).** 45 of 153 negative Play reviews; 7 negative App Store reviews.
  - "always says user setup failed" (GP, 2026-07-18).
  - Google sign-in leads to a black screen. Five Play reviews, Aug-Oct 2026.
- **The storefront itself errors.** "your storefront doesn't load and gives an error message. Great way to lose business" (AS, 2026-06-22).
- **Support (pattern).**
  - "it's been almost two weeks with no response" ([TP](https://www.trustpilot.com/review/beacons.ai), 2026-07-30).
  - Its AI chat "is absolutely useless" (AS, 2026-11-21).
- **Payouts.**
  - "Affiliate payouts (~$728 / €600) have been marked as pending/processing for over one year" (TP, 2026-02-18).
  - A missing sale took "weeks of back n forth" (GP, 2026-11-05).
  - Repeated across Trustpilot and Play.
- **Paid but not delivered** (single reviews):
  - A $30/mo plan still showing Beacons branding (TP, 2026-10-20).
  - Paid for a domain and heard nothing back (AS, 2026-11-06).
- **Too much.** "this one has way more options than what I need" (AS, 2024-07-18). A single review, but it echoes Product Hunt's "Beacons tries to do everything".

### Stan
**Works**
- Easy to start selling. 42 of 110 positive App Store reviews mention ease. "goes from idea to offer landing page quick" (AS, 2026-07-04).
- Fast cash-outs for some: "cashouts from this platform arrive to my bank in like 10 minutes" (AS, 2026-11-11).
- Named support agents praised on Trustpilot. Many of these are invited reviews thanking a specific agent, so discount them.

**Complaints**
- **Payouts held (pattern).** 9 of 20 Trustpilot 1★.
  - "Stan cannot tell me when I will be paid" ([TP 1★](https://www.trustpilot.com/review/stan.store?stars=1), 2026-12-10).
  - "always just says available soon" (AS, 2026-05-15).
- **Support unreachable (pattern).** 9 of 20 Trustpilot 1★. "emailed your support team several times and contacted you on Instagram. No reply." (TP, 2026-12-22).
- **Paying with no sales (repeat, about 5 App Store reviews).** "paying money for nothing" (AS, 2026-12-18). Stan has no free plan, so a creator pays before they have any audience.
- **Charged after cancelling** (several). "I deleted my account during the free trial, and i was charged" (TP, 2026-08-25).
- **Sign-up rejects valid US phone numbers.** 3 App Store reviews, 2025.

### Komi
- Only 16 Trustpilot reviews, most from 2022, and no app.
- **Praise:** "The interface is clean, fast, and very easy to use" (TP, 2025-12-02).
- **Complaint:** "they didn't clarify that it only functions if you pay monthly or yearly" (TP, 2026-08-11). This conflicts with the free "Starter" plan noted in `competitors.md`, so either the reviewer missed it or the plan changed. Unresolved.
- Too few reviews to call anything a pattern.

### Milkshake
**Works**
- Looks, swipeable "cards", and free customization. 128 of 463 positive reviews mention customize or design; it is the main reason reviewers left Linktree (pattern, 34 reviews).
  - "LinkTree was super dull unless you paid" (AS, 2021-02-01).
  - "Free that's ACTUALLY free… No surprise paywalls or trials that run out" (AS, 2026-12-07).
- Mobile-first editing that is easy on a phone.

**Complaints**
- **Phone only, no desktop editor (repeat, 2022-24).** "the biggest factor that made me switch is the fact that I can't edit my pages on the web" (AS, 2022-03-28). Whether this is still true was not checked; the help URL returned 404.
- **Templates feel dated, and options were removed** (2026, 2 reviews):
  - "They look so outdated and ugly. The fonts are all horrible." (AS, 2026-10-27).
  - "Used to have a grid format, now it's just card presets" (AS, 2026-10-11).
- **A paywall shows up mid-flow.** "when you finally find one you like it tells you, you need to pay $6.99" (AS, 2026-01-07).
- **Stats bug.** "ruined all of my insights. It's saying I have 0 clicks" (AS, 2022-04-01). A single review, but it is the only analytics-accuracy complaint found in any app.

### Carrd
- **Works:**
  - Fast and cheap: "Dead simple. Carrd is like the Notepad of landing pages" ([PH](https://www.producthunt.com/products/carrd/reviews)).
  - Free tier: "it was FREE!!!!" ([TP](https://www.trustpilot.com/review/carrd.co), 2026-03-05).
- **Complaints:** from the 19 visible Trustpilot 1★ reviews ([TP 1★](https://www.trustpilot.com/review/carrd.co?stars=1)).
  - **Unexplained takedowns** (4-5): "taken down for an unexplained reason" (2026-06-13).
  - **Lost work, no autosave** (3): "relaying on auto-save options most other providers offer" (2025-07-28).
  - **Templates locked to higher plans** (2): "most templates are unusable unless you upgrade" (2025-12-25).
  - **Only sections, not pages** (PH): "you can only make sections, not pages :(".

### Later (Link in Bio)
- Almost all reviews are about the scheduler. Link in Bio complaints are old (2019-2022) and all say the same thing: **you can't edit Link in Bio from the mobile app**. Examples: "I only use Linkin.bio and can't for the life of me understand why I can't do this using the app" (AS, 2020-05-03), with about 12 similar reviews. Whether that is fixed now was not verified.
- **Praise (older):** "The best feature IMO is the Link In Bio" (AS, 2021-08-16).
- **Company-level complaints that a link-in-bio buyer inherits:**
  - Refund refusals after auto-renewal: "they don't do refunds and that it's in their terms of service" ([TP](https://www.trustpilot.com/review/later.com), 2026-06-13).
  - Instagram connection failures. This is the main Trustpilot theme, and 2026 App Store reviews are 70% ≤2★.

### Lnk.Bio
- **Works:**
  - One-time pricing: "One time payment for great features unlike linktr.ee" ([TP](https://www.trustpilot.com/review/lnk.bio), 2026-04-01). Confirmed: the App Store lists "Lnk.Bio UNIQUE / One-time $24.99" and "MINI / one-time $9.99" ([AS](https://apps.apple.com/us/app/id1643246314)).
  - Customization: "Tons of customization compared to Linktree" (AS, 2024-07-27).
  - Responsive help desk (several).
- **Complaints:**
  - Moderation blocks: "I just shared one Youtube video link and my account blocked" (TP, 2026-06-15; later reactivated).
  - An impersonation accusation after a purchase (AS, 2025-04-10).
  - Settings are hard to navigate (single review).

### Bio.link
- **Works:**
  - Free and simple: "everything is free in it, like Linktree used to be before it got greedy" (AS, 2022-12-17).
  - Support: "the support is just ridiculously great" ([TP](https://www.trustpilot.com/review/bio.link), 2023).
- **Complaints:**
  - Onboarding loops and saves that fail (several, 2025): "it shuts down when I press SAVE!" (AS, 2025-04-17).
  - Blurry custom backgrounds (single review).
  - A QR code was requested in 2024; it has one now per Trustpilot's summary.
  - No Trustpilot reviews in the last 12 months, and only 17 Play reviews in 2026. The product looks quiet.

### Taplink, Hoo.be, Campsite, Snipfeed
- **Taplink:** no real user-review base in English. Product Hunt shows 5.0 from 316 reviews, but every snippet reads like marketing copy ("high-converting landing page on Instagram for 20 minutes"), so it is low trust. Trustpilot has 1 review.
- **Hoo.be:** no user reviews found on any source checked. Its complaints in search results come from competitors' blogs (seller fees of 9% free / 5% Pro).
- **Campsite:** 13 Trustpilot reviews, none in the last year. The latest complaint: "no phone number, they don't reply to emails, they don't answer the contact us form" ([TP](https://www.trustpilot.com/review/campsite.bio), 2024-08-02). Older praise: "the crazy customizable design" (2022).
- **Snipfeed:** absorbed into Planoly, whose reviews are about its scheduler.
  - "Planoly quietly charged me for 6 years without any notification" ([TP](https://www.trustpilot.com/review/planoly.com), 2025-07-20).
  - 75% of 2026 App Store written reviews are ≤2★.

## 3. Complaint themes across competitors

| Theme | Who suffers it | Evidence | Opening for Porch |
|---|---|---|---|
| **App or editor breaks** (crash, freeze, can't add or reorder a link) | Linktree, Beacons, Later, Bio.link, Stan, Milkshake (older) | Linktree AS 59/238 negative; Later AS 111/342; Beacons black screen ×5 (GP) | A boring, reliable editor is a feature. Ship a web editor that works on a phone before shipping any native app |
| **Can't sign up or log in** | Beacons (worst), Linktree, Stan (phone validation), Bio.link | Beacons GP login 45/153 negative | Email magic link or passkey; never force connecting a social account to sign up (Beacons forced other people's accounts: AS 2025-06-27) |
| **Trial auto-charge, renewal, no refund** | Linktree, Later, Planoly, Stan, Beacons | Linktree TP 11/20 1★; Later and Planoly TP main theme | No card for the free plan; renewal email 7 days before; a no-questions refund window. Say it on the pricing page |
| **No human support** | Beacons, Stan, Linktree, Later, Campsite | 9/20 Stan TP 1★; Beacons TP and AS; Linktree "escalation" loops | A named human reply within a published time |
| **Bans and moderation without reasons** | Linktree, Carrd, Lnk.Bio | Linktree AS 14; Carrd TP 4-5/19 1★; Lnk.Bio TP | Published rules, a notice with the reason, an appeal, and export kept available during a suspension |
| **Paywalled look and upsell nags** | Linktree, Milkshake (mid-flow), Carrd (templates) | "pay to put a solid color background"; design replaced unless paid (Dec 2026) | Porch's free tier already promises customization. Never take away a look a user has (grandfather it) |
| **Payouts held** | Stan, Beacons, Linktree (affiliate) | Stan TP 9/20 1★; Beacons $728 held over a year | Not relevant: selling is cut. Say "we never hold your money" because Porch never touches it |
| **Paying before earning** | Stan (no free plan) | "paying money for nothing" | Free plan with the main feature (attribution) included |
| **AI and terms worries** | Linktree (2026) | 8 AS reviews June-Nov 2026 | A plain-English promise: your photos and links are not used to train AI |
| **Accessibility** | Linktree app | 6 AS reviews (VoiceOver unusable) | Build for VoiceOver from day one, and say so |
| **Analytics accuracy** | Milkshake (single, 2022) | 1 review | Not a felt pain in reviews; see section 5 |

## 4. Winning vs. failing features

| Feature | Verdict | Evidence |
|---|---|---|
| Free customization (backgrounds, fonts, cards) | **Wins.** The #1 reason to switch away from Linktree | 34 Milkshake reviews compare it to Linktree, nearly all on design; Bio.link and Lnk.Bio "better than Linktree" reviews say the same |
| "Truly free" free tier | **Wins** | Milkshake's top 2026 praise; Bio.link "everything is free" |
| One-time or lifetime price | **Wins**, where offered | Lnk.Bio (TP and AS) is the only one, and it is praised for it |
| Simple setup, "all links in one place" | **Wins.** Table stakes | Top positive theme everywhere |
| Static QR code that survives page edits | **Wins** (small) | Linktree praise ×3; Bio.link users asked for one |
| Selling digital products easily | **Wins for Stan** (but cut from Porch) | Stan 4.87; the complaints are about payouts, not the store |
| All-in-one AI setup (Beacons) | **Mixed.** Loved by some, "a bit much" for others, and the AI support is hated | Beacons AS and PH |
| AI features in general (Linktree) | **Backfires** with artists and authors | 8 AS reviews, mid-2026 |
| Shop, affiliate and commission links (Linktree) | **Annoys** people who only want links | "trying to force me to use the commissions" (AS, 2026-12-11); "Can't get rid of Shop!" (AS, 2026-11-04) |
| Messaging and DM automation (Linktree, Stan) | **Breaks often** | "the automation DM feature I pay for doesn't work" (AS, 2026-10-13); Stan "Auto DMs do not work" (AS, 2026-09-21) |
| Mobile-only editing (Milkshake) or desktop-only editing (Later, older) | **Fails** either way | Milkshake 2022 "can't edit on the web"; Later 2019-22 "can't do this using the app" |
| Analytics | **Rarely mentioned** either way | "analytics" appears in 9/235 Linktree positive reviews and 27/463 Milkshake positive reviews |

## 5. Gaps nobody fills well

1. **Reliable editing on a phone and the web from one account.** Every big player has a recent pattern of the editor breaking (section 3).
2. **Honest billing.** No competitor is praised for it except Milkshake ("no surprise paywalls") and Lnk.Bio (one-time pricing).
3. **Moderation with reasons and an appeal.** Linktree has a form, but the reviews show "decision is final". No one else publishes one (see `competitors.md`).
4. **A page for people who don't want to monetize.** "for someone who is not interested in monetizing my online presence, and for some reason this is apparently too much to ask for" (Linktree AS, 2026-10-10). The leaders are drifting toward commerce, AI and shops, and some users resent it.
5. **Accessibility.** No competitor is praised for it; Linktree is criticized.
6. **Per-post attribution.** Not offered (see `competitors.md`), and **not asked for in reviews either**. This is a gap in supply, but there is **no evidence yet of demand** from review text. Users talk about looks, reliability and money, not about measurement.

## 6. What this means for Porch (ranked)

1. **Treat reliability as the product.** The category leader loses most of its written reviews to crashes and broken editing. A fast, never-broken editor that works on a phone is the cheapest differentiator, and it is the one users most visibly punish others for.
2. **Make the free look generous and never take it back.** Polaroid or circle photo, background, banner and link styles, all free, is exactly what drives people from Linktree to Milkshake. Promise in writing that a look a user has will not be paywalled later.
3. **Test the per-post pitch before betting on it.** Reviews show no demand for "which post sent visitors". Run a landing-page or waitlist test with that headline against a "beautiful free page" headline before building deep analytics. If attribution stays the lead message, explain it in plain words ("your Tuesday reel sent 212 people"), because users don't use analytics vocabulary.
4. **Make billing honest, and say so on the pricing page.** No card for free, a reminder before renewal, an easy refund, and cancel in two clicks on the web. When pricing is decided, consider a one-time option like Lnk.Bio's; it is the only pricing model users praise.
5. **Have a human answer support, with a published response time.** It is cheap at Porch's scale and rare in the category.
6. **Publish the moderation rules, the notice and the appeal path, and keep export available during a suspension.** This answers the Linktree and Carrd ban stories, and it fits the data-export plan.
7. **Keep sign-up to email or passkey only, and never require connecting a social account.** Beacons' sign-up failures are its biggest complaint.
8. **Accessibility and an AI promise:** VoiceOver-checked pages and editor, and a line saying "we don't train AI on your page". Both are small and both answer real complaints.
9. **Don't add shop, DM or affiliate clutter.** It annoys link-only users and it breaks often elsewhere. Cutting selling is supported by this evidence.

## 7. Limits

- **G2 and Capterra** returned 403 to every fetch; no ratings from them.
- **Reddit:** the fetcher refuses reddit.com and old.reddit.com, and web search returned no threads to open. No Reddit evidence is included.
- **Review samples are the newest reviews only:** up to 500 per app on the App Store (Linktree's 500 go back to 2023-07) and 300 per app on Play. They are US/English only. Theme counts come from keyword matching, so they are approximate and can double-count.
- **Star ratings vs. written reviews:** the headline ratings include text-free prompted ratings, so the "≤2★ share" figures describe written reviews only. Neither number is a measure of overall satisfaction.
- **Trustpilot:**
  - Several profiles are unclaimed or not inviting reviews (Beacons, Later, Carrd, Lnk.Bio).
  - Stan's high score includes many invited reviews thanking named support agents.
  - Trustpilot counts are of reviews shown on one page, not the full set.
- **Product Hunt:** Taplink's 5.0 from 316 reviews looks solicited. Hoo.be and Campsite pages were 404.
- **No ratings exist for:** Komi, Carrd, Hoo.be, Campsite or Taplink in either app store (no official apps found). Hoo.be has no user reviews anywhere checked.
- **Not verified:**
  - Whether Linktree's design-reset story reflects a policy change.
  - Linktree's 2026 terms and AI wording (only a competitor's blog reports it).
  - A Trustpilot review quoting a Linktree "security incident" notice (search found no report of it).
  - Whether Milkshake now has a web editor, and whether Later's Link in Bio is now editable in its app.
  - Lnk.Bio and Bio.link pricing pages (Cloudflare-blocked). Lnk.Bio's one-time prices come from its App Store in-app purchase list.
- **Not covered:** the Later and Planoly scores are for the whole product, not only link-in-bio.
