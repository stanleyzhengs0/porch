# Growing past a page of links: the plan

What we build after R1, in what order, what each step needs from outside, and what it costs. It is built on
three research notes, read on 2026-12-28, which cite every claim:
[`docs/research/competitors.md`](../research/competitors.md),
[`docs/research/obligations.md`](../research/obligations.md) and
[`docs/research/demand-and-economics.md`](../research/demand-and-economics.md). This is a plan, not legal advice:
"lawyer" below means a lawyer has to answer it before that step ships.

The name is still open (Porch, Outro, Postcode, Perch). This doc says "Outro".

## 0. The owner's direction (2026-12-28)

This overrides the order and pricing below where they differ.

- **First version: simple.** A page, sign-up, and customizing your profile and your links:
  - **Profile:** the photo as a Polaroid card or a plain circle; a sharp or soft (bokeh) circle edge; a background
    colour; a banner behind the photo.
  - **Links:** shape, fill, colour, and app icons, for all links, and a colour for one link.
- **Analytics is the main selling point**, built next. Visits and per-post links are counted from the first version
  so that, when the stats screens ship, they have a history to show (stats can't show a past nobody recorded).
- **Selling is cut** (EARN below). The owner doesn't see it fitting the product, and the research shows no edge there.
- **Pricing and payment come at the very end.** Nothing in the first version or in analytics is locked behind a plan.
  §6 stays as research for then, not a decision.

## 1. The idea in one line

**Outro shows a creator which post sent each fan, for free, and then helps them keep, prove and (only if asked)
earn from those fans.** Every layer grows from that one advantage, in that order: see, keep, prove, earn, teams.

## 2. What the research changed

| Finding | What it changes |
|---|---|
| **No competitor tells a creator which post sent each visitor.** Later counts taps on a post's tile; Campsite Pro+ ($24/mo) has an Instagram report by post; the rest stop at "Instagram" (competitors.md) | The gap is real. Keep it free and lead with it |
| **No in-app browser documents what it sends about where a visitor came from** (Instagram, TikTok, X). A distinct link per post is the only reliable signal, and it counts taps, not people (obligations.md) | "Which post" works only where the creator puts that post's own link. See §3 |
| **Instagram and TikTok posts can't carry their own clickable link**; the bio has one (competitors.md) | The biggest product question. §3 offers three ways round it |
| **A verified media kit is not new**: Linktree has one (numbers can't be edited, PDF on Pro+) and Beacons' is free. Beacons and Komi also show which app sent visitors on their free plans, and Beacons sends 50 fan emails a month free (competitors.md) | PROVE leads with per-post proof, which no kit has, not with "verified". "Which app" moves to Free. Emailing fans is catching up, not an edge |
| **Linktree has no own domain at any price**; Stan only at $299/mo; stats export is Premium-only at Linktree (competitors.md) | The $29/year plan already beats them on domain, logo and history |
| **Brands rank content performance high and follower count last**; 67% of marketers call measuring results the hardest part (demand-and-economics.md) | A media kit built from Outro's own measured numbers is worth building (PROVE) |
| **Free plans take 9–12% of sales**; 0% costs $14–30/mo (competitors.md) | Selling with no platform fee is a real wedge, if we ever sell |
| **Linktree has 70M+ users and earns about $1 a user a year** (demand-and-economics.md) | Most will never pay. Free pages must cost little and advertise Outro |
| **$29/year nets about $27.50**; one disputed charge's $15 fee wipes out more than half of that (demand-and-economics.md) | Price at $39–48 listed, $29 as a founding price (§6) |
| **One creator's spam can get the whole email account shut off** (Resend: complaints under 0.08%); CAN-SPAM fines up to $53,088 an email (obligations.md) | Fan email needs double opt-in, per-creator limits and a kill switch before anyone sends |
| **Stripe lists creator tips and digital goods as restricted** (obligations.md) | Ask Stripe before building EARN |
| **Only numbers pulled from a platform's API may be called verified** (FTC 16 CFR 465.8; obligations.md) | PROVE pulls from APIs, stamps the date, labels typed numbers "self-reported" |
| **EU users need a notice-and-action process and an EU legal representative, with no small-company exemption** (DSA; obligations.md) | US first. Europe only after a lawyer |
| **"No cookies" may still need consent in the EU for tracking links** (EDPB 2/2023; obligations.md) | A lawyer's written opinion before we promise consent-free counting in the EU |

## 3. Making "which post sent them" work on Instagram and TikTok

A post link (`outro.link/noor/kiln`, R2.17) tells us the post only if a visitor reaches the page through it.
Where links can go:

| Where | A link per post? |
|---|---|
| YouTube descriptions and pinned comments, story link stickers, newsletters, Pinterest, X and Threads posts | **Yes**: put the post's own link there |
| An Instagram or TikTok post | **No**: only the bio has a clickable link |

Three ways to cover the bio, which can work together:

1. **Swap the bio link when you post.** Outro gives each post a link. You put it in your bio when the post goes
   up, and every visit until the next swap counts to that post. It's exact, but it's a chore. One tap to copy
   the newest link makes it easier.
2. **One bio link, and Outro guesses by time.** Visits rise after a post goes up. Outro says "probably your
   Tuesday reel", labelled as a guess, never as a count. No extra work, but it's less sure.
3. **Story stickers.** On Instagram a story can carry a link. Each story gets a post link, and that's exact.

**Decision for the owner** (and a question for the creator conversations): is a guess from timing good enough, or
will creators swap bio links? R2.17 should ship (1) and (3). (2) is a candidate for later.

## 4. The layers

Each layer is a release with a gate in front, like the R2 gate (5 creators say yes before we build).

| Layer | Release | What it adds | Gate before building |
|---|---|---|---|
| **SEE** | R1–R3 (planned) | The page, a link per post, stats by post and app, own domain, no logo | R2: 5 creators say they'd switch |
| **KEEP** | R5 → R6 | Fans leave their email (R5); then the creator emails them: "a new video is up" | 3 of the first paying creators ask to email their fans |
| **PROVE** | R7 | A media kit with numbers we measured or pulled from the platforms' own APIs, dated, shared as a link | 3 creators say a brand asked them for numbers |
| **EARN** | R8, only if asked | Tips, downloads, bookings on the creator's own Stripe account, no Outro fee | Stripe approves the model, and 5 creators sell something today |
| **TEAMS** | Later | Managers and agencies running many pages, with roles and an audit log | 2 agencies ask, and one would pay |

### SEE (R1–R3, mostly planned)

- **Build:** per-post links (R2.17), counts per link and day (already the shape of `hits`), the bio-swap helper
  and story stickers (§3), plain-words stats ("your Tuesday reel sent 212 people").
- **From outside:** nothing new.
- **Legal:** counts stay aggregate, with no per-visitor id in any link. Update the privacy notice. Before Europe:
  a lawyer's opinion on ePrivacy for tracking links.
- **Also before R2 opens:** the scaling story (page cache cleared on edit, daily totals, a time limit on raw hits,
  a rate limit on `/api/hit`, a load test of a viral spike).

### KEEP (R5 sign-ups, R6 sending)

- **Build:**
  - double opt-in and a consent log (already in R5);
  - one-click unsubscribe;
  - a suppression list;
  - bounce and complaint webhooks;
  - per-creator send limits;
  - an abuse kill switch;
  - the creator's postal address in every email (CAN-SPAM);
  - a cap on contacts per plan.
- **From outside:** Resend's paid plan, a sending domain with SPF, DKIM and DMARC, and DMARC monitoring.
  Consider a separate sending domain or Resend account per risk tier, so one creator can't shut off everyone's
  mail.
- **Legal:** CAN-SPAM (responsibility can't be signed away); Gmail and Yahoo bulk-sender rules (Outro is a bulk
  sender counted across all creators); GDPR and UK GDPR consent and records, with Outro as processor and the
  creator as controller (wording for a lawyer); CASL and PECR are unverified.
- **Cost:** sending is the only cost that grows with a creator's audience. 1,000 fans emailed four times a month
  costs about $2.80–4.30 a month, so it belongs in a paid plan with a cap.

### PROVE (R7)

- **Build:**
  - sign in to Instagram, TikTok and YouTube to read their numbers;
  - a nightly pull;
  - each number stamped "from YouTube, 3 Jan";
  - Outro's own measured numbers (visits, which post);
  - typed-in numbers labelled "self-reported";
  - a share link for brands that can't be edited.
- **From outside:** Meta app review (advanced access), TikTok app review, Google OAuth verification. Each takes
  weeks, so start early.
- **Legal:** never call a number "verified" unless we pulled it (FTC 16 CFR 465.8). The kit's terms say where each
  number came from.
- **Competition:** Linktree's verified kit is a Pro+ feature, needs 50 views in 90 days, and has no per-post
  proof. Beacons' kit is free but doesn't say how its numbers are checked.

### EARN: cut (the owner, 2026-12-28)

Kept as a record of what it would take.


- **Build:** Stripe Connect onboarding; **direct charges with Stripe carrying losses**, so the creator's account
  takes refunds and disputes, and Stripe handles identity checks, negative balances and 1099-Ks; webhooks; file
  delivery for downloads; a refund screen.
- **From outside:** Stripe's review of the model first (tips and digital goods are restricted), and Stripe Tax for
  creators who want it.
- **Legal:** who owes sales tax and VAT on digital goods is unresolved (lawyer and accountant); refund rules;
  content rules (no adult content).
- **Money:** no Outro fee costs us nothing with creators' own accounts. It's the wedge against 9–12% fees.
- **Watch out:** Stan and Beacons already fight over this. Building it makes us a store, and every store needs
  support.

### TEAMS (later)

- **Build:** organisations, roles (owner, admin, editor, viewer), grants per creator, an audit log, revoke. An
  agency can't see fan emails unless the creator grants it.
- **Legal:** data-processing wording for agencies (lawyer).
- **Competition:** Linktree $588/yr for 9 pages; Stan $3,000/yr; Campsite $14/mo; Beacons none. A middle price
  fits.

### MEETING IN PERSON (the owner, 2026-12-28)

The owner wants a bump: two phones touch, the card moves across. What a phone allows, checked 2026-12-28:

- **iPhone to iPhone works today, with no app.** With a web page open in Safari, holding two iPhones on iOS 17 or later together AirDrops that page ([MacStories](https://www.macstories.net/stories/ios-and-ipados-17-the-macstories-review/14/); Apple's [AirDrop help](https://support.apple.com/en-eg/HT204144) names holding devices together). So S12 lives at the page's QR address, and the bump hands over the page itself (SHARE-5). To check by hand on two iPhones, from Safari and from a home-screen copy.
- **NameDrop can't carry it.** It shares only a name, the phone number or email picked, and the Contact Poster ([Apple](https://support.apple.com/guide/personal-safety/ips97e16d3b1/web)), so no link.
- **Our own bump can't be built on the web, and barely in an app.** Web NFC runs only in Chrome on Android, and Safari opposes it ([caniuse](https://caniuse.com/webnfc)). iPhone apps get phone-to-phone NFC only for payments and keys, and in the EEA ([Apple](https://developer.apple.com/support/hce-transactions-in-apps)); an app's own bump would need both people to have the app.
- **Later, if creators ask: a tap card or sticker.** An NFC tag holding the QR address opens the page on any recent iPhone or Android with no app. Chrome on Android can write one from S11 with Web NFC. It's a physical product, so it goes to the creator conversations first (question 9).

### Everywhere, before R2 opens sign-up

| Must-do | Cost | Who |
|---|---|---|
| Register a DMCA agent with the US Copyright Office | $6 for 3 years | Owner |
| Creators must be 13+ (COPPA; the amended rule's 2026 date needs checking) | Age line at sign-up | Build |
| A report form and a notice-and-action process (already R2: S19–S21) | — | Build |
| WCAG 2.2 AA (already a gate) | — | Build |
| Terms, rules and privacy read by a lawyer (already R2) | Lawyer | Owner |
| US only at launch; EU and UK after a lawyer on the DSA and UK representative rules | Lawyer | Owner |

## 5. Releases, updated

The owner's order from §0; `docs/app/stories.md` follows it (renumbered 2026-12-28).

| Release | Adds | Notes |
|---|---|---|
| R1 Go live | Your page, visit counting, QR | Done but the domain |
| Gate | 15–20 creator conversations | New questions (§7) |
| R2 Anyone can have a page | Sign-up (handles build the page), the editor, profile and link customization, a link per post, QR, full download, account deletion, safety | Counting runs quietly; no stats screens yet. The scaling story; DMCA agent; age line |
| R3 Analytics | Which post sent them, which app, country and device, longer history, comparing posts, the Monday email and the swap reminder | The main selling point. All free until pricing |
| R4 Easy to switch | Scheduled links, Linktree import, broken-link alerts | — |
| R5 Grow | YouTube video, fan sign-ups | — |
| Later | Email your fans, the media kit, teams; Europe; a phone app | Each behind its gate (§4) |
| R6 Pricing, last | Pricing and payment | The payment check, then a paid plan (§6) |

## 6. Pricing

**Decided last (§0).** What follows is research for then, not a plan.

| Plan | Price | Includes |
|---|---|---|
| **Free** | $0 | Your page, links per post and stats by post (30 days), which app, country and device, the Polaroid look and five more themes, the QR code, full download |
| **Plus** | **$39–48 a year listed; $29 founding** for early creators, locked while they stay | Which post sent them for 12 months, compare posts side by side, own domain, no logo, scheduled links |
| **Pro** (from R6) | About **$90 a year** (yearly first: $90/yr nets $86, $9/mo nets $8.33) | Plus, email your fans (contacts capped), a media kit backed by per-post numbers, selling with no Outro fee. Not on the plans page until it ships |
| **Teams** | Per creator managed, to set later | Roles, audit log, many pages |

**Why not cheaper:** the owner's own reaction, that a $29 page "looks like a scam", and the economics both say a
very low price needs a clear reason. "Founding price" gives one.

**Break-even** (demand-and-economics.md, estimates): servers cost about $81 a month at 1,000 creators, $229 at
10,000 and $3,900 at 100,000. Paid share needed to cover servers plus $200 a month of overhead: 12% at 1,000
creators, about 2% at 10,000 and above. Good freemium tools convert 3–5%. **It needs about 10,000 creators to pay
its way.** Before that, it's the owner's project.

## 7. Questions to add to the creator conversations

1. Where do your fans come from: posts, stories, YouTube? Would you swap your bio link each time you post, or is
   "probably this post" good enough?
2. Has a brand ever asked you for numbers? What did you send them?
3. Do you collect fans' emails? Would you email them from here?
4. Do you sell anything today? Where, and what fee do you pay?
5. Which name would you put in your bio (Porch, Outro, Postcode, Perch)?
6. Would you pay $39–48 a year for your own domain, no logo and a year of stats?
7. Do you work with a manager or agency?
8. The headline test (plan §2, the gate): which of "A beautiful page for your links, free" and "See which post sent them" made you want to sign up? Count sign-ups per headline, not answers.
9. Do you meet people in person who should see your page? Would you carry a card or sticker they could tap with their phone?

## 8. Still unknown

- What Instagram, TikTok and X's in-app browsers actually send. We can test this ourselves once R1 is live:
  tap your own bio link from each app and read what arrives.
- Whether creators will swap bio links (§3).
- Linktree's exact current prices (its pricing page wouldn't render; the figures are a third-party reading from
  November), and the details of Komi's and hoo.be's plans.
- Real costs at scale: the model is arithmetic on list prices, not a load test.
- Everything marked "lawyer" in §4.
