# Porch / Outro: creator demand and unit economics

Research for the plan in [`docs/plan.md`](../plan.md). All sources read 2026-12-28 unless a line says otherwise.
**Sourced** = a number from the cited page. **Estimate** = my assumption or arithmetic; every estimate says so.
Third-party summaries of a vendor's price are marked as such where the vendor's own page could not be read.

## Summary (10 lines)

1. Demand is real and huge at the top of the funnel: Linktree passed 50M users in May 2024 (sourced) and says 70M+ by April 2025 (its own figure via Sacra), but paid revenue is modest: Sacra estimates $55.5M in 2024.
2. Most creators earn little: 67% of 5,095 creators earn under $10k a year from creating (CreatorIQ 2026); 46% of full-time creators earned under $1k (Linktree 2022). The paying market is a minority with real income.
3. Brands rank "suitability" and "content performance" above follower count (CreatorIQ 2026), and 67% of ANA marketers call influencer measurement the hardest step: proof of which post drove clicks is a real brand-side need, which supports Porch's per-post stats and a verified media kit.
4. Competitor complaints that recur (signals, not samples): analytics locked behind paid tiers, surprise renewals and refused refunds, logo removal costs extra, domains you don't own, unanswered support, slow payouts.
5. Linktree has no custom domain on any plan (its help centre); its Pro plan ($14/mo annual, $168/yr, third-party read of its pricing page) is the cheapest way to get 365-day stats and no logo. Porch's $29/yr bundle of domain + no logo + 12 months is 17% of that.
6. Freemium benchmarks: 3-5% free-to-paid is good, 6-8% great for self-serve (Lenny/Poyar, 1,000+ products); B2C converts lower than B2B (ChartMogul 2026).
7. Infra cost per free creator at 1,000 visits/month is about **$0.08 / $0.02 / $0.04 per month** at 1k / 10k / 100k creators (estimate); at a more typical 200 visits it is $0.06 / $0.01 / $0.014.
8. $29/yr nets **$27.51** after Stripe card fee, Billing and Tax Basic on a US card (5.1% total), about $26.79 on a foreign card needing conversion.
9. Infra-only break-even is **3.6% paid at 1k creators, 1.0% at 10k, 1.7% at 100k** (estimate). Add an assumed $200/month for legal, accounting and tools and 1k creators needs 12% paid: $29/yr only works at 10k+ creators.
10. Recommendation: keep $29 as a founding price, list the plan at $39-$48/yr, cap fan-email contacts in any future Pro (email is the one feature whose cost scales with the creator's audience), and never charge a cut of sales.

## The model (estimate)

Assumptions: every creator, free or paid, gets **1,000 visits a month**; numbers in brackets are the same model at 200 visits.
Monthly USD. Inputs and how each line is computed are under "Model assumptions" below.

| | 1k creators | 10k creators | 100k creators |
|---|---|---|---|
| Visits a month | 1M | 10M | 100M |
| Vercel Pro (base $20 incl. $20 credit, CDN tier, functions past the credit) | $40 (CDN $20 tier) | $120 (CDN $100 tier) | $2,503 (past the top tier: on demand) |
| Neon (compute always on + storage, 12 months of raw hits) | $20 (0.25 CU, Launch) | $88 (1 CU, Launch) | $595 (3 CU, Scale) |
| Resend (5 emails per creator a month) | $20 (Pro) | $20 (Pro) | $350 (Scale 500k) |
| Google Web Risk (10 link checks per creator a month) | $0 | $0 | $450 |
| Porch's own domain | $1 | $1 | $1 |
| **Total infra a month** | **$81** ($61) | **$229** ($98) | **$3,900** ($1,369) |
| **Per free creator a month** | **$0.081** ($0.061) | **$0.023** ($0.010) | **$0.039** ($0.014) |
| Extra cost of a paid creator a month | Stripe $0.124 (=$1.49/yr) + custom domain $0 | same | same |
| Net revenue per paid creator a month ($27.51/12) | $2.29 | $2.29 | $2.29 |
| **Break-even paid share, infra only** | **36 paid = 3.6%** (2.6%) | **100 = 1.0%** (0.4%) | **1,701 = 1.7%** (0.6%) |
| Break-even with an assumed $200/mo fixed overhead | 123 = 12.3% | 188 = 1.9% | 1,788 = 1.8% |
| Revenue a year at 3-5% paid (good benchmark), net | $825-$1,375 | $8.3k-$13.8k | $83k-$138k |

Reading it: cost per creator is pennies at every size; what decides profit is fixed costs at small scale and Vercel's CDN at 100k.
At 100k creators and 1,000 visits each, 430M CDN requests pass Vercel's top Flat Rate tier (150M) and move to on-demand
($2 per 1M requests, $0.15/GB): that one line is 60% of the bill, and the point to negotiate Enterprise or move static
pages to a cheaper CDN. Cutting a page to 3 requests (inline CSS) lowers it by about a quarter.

### Stripe on each price (sourced rates, my arithmetic)

| Price | Card 2.9% + 30c | Billing 0.7% | Tax Basic 0.5% | Total fee | Net | Fee share |
|---|---|---|---|---|---|---|
| $29 / year | $1.141 | $0.203 | $0.145 | $1.489 | **$27.51** | 5.1% |
| $29 / year, foreign card + conversion (+1.5% +1%) | $1.866 | $0.203 | $0.145 | $2.214 | $26.79 | 7.6% |
| $29 / year via Managed Payments (merchant of record, +3.5%, replaces Tax) | $1.141 | $0.203 | (in 3.5%) $1.015 | $2.359 | $26.64 | 8.1% |
| $9 / month | $0.561 | $0.063 | $0.045 | $0.669 | $8.33 | 7.4% |
| $90 / year | $2.910 | $0.630 | $0.450 | $3.990 | $86.01 | 4.4% |

One dispute ($15 fee) costs more than half a year's net on the $29 plan; refunds don't return Stripe's fees. Annual billing
keeps the 30c fixed fee to once a year, which is why $29/yr loses only 5.1% while $9/mo loses 7.4%.
Selling without Billing (a yearly one-time Checkout payment, no auto-renew) saves the 0.7%, about $0.20 a year.

### Model assumptions (all estimates)

- Per visit: 4 CDN requests (HTML from cache, portrait image, CSS/font, analytics beacon), 100 KB sent, 0.3 link taps (each 1 request + 1 function).
- Functions: 1.3 invocations per visit, 10 ms active CPU, 50 ms wall at 1 GB. At 1k-10k creators this fits inside Vercel's $20 credit.
- Database: one 200-byte row per beacon or tap, kept raw 12 months for everyone (simplest; free accounts see 30 days). Traffic is continuous, so Neon never scales to zero: a minimum compute is always billed. Compute sizes (0.25 / 1 / 3 CU average) are guesses for 0.5 / 5 / 50 writes a second average; a load test should replace them.
- Email: 5 a creator a month (sign-in links, a weekly stats note, renewal reminders); Resend's free plan is capped at 100 a day, so Pro from 1k creators.
- Not counted: the owner's time, a lawyer and an accountant (the $200/month overhead row is a placeholder), error tracking, support tools, chargebacks, sales tax registration costs, refunds.
- Visits: 1,000 a month for every creator is high for a free base where most creators earn under $10k a year; it is the brief's figure, kept as a conservative case, with 200 as the likely one.

## Part A: creator demand

### How many creators, and how many use link-in-bio tools

| Figure | Value | Source |
|---|---|---|
| Linktree users | 50M+ (May 2024); about 41M Dec 2023, 47M Mar 2024 | [TechCrunch, 2024-05-22](https://techcrunch.com/2024/05/22/linktree-surpasses-50m-users-rolls-out-beta-social-commerce-program/), [Linktree blog](https://linktr.ee/blog/50-million-linkers-on-linktree) |
| Linktree users | 70M+ (April 2025, Linktree's figure) | [Sacra](https://sacra.com/c/linktree/) |
| Linktree revenue | $55.5M in 2024, ~$37M in 2023 (**Sacra estimate**, not disclosed by Linktree) | [Sacra](https://sacra.com/c/linktree/) |
| Linktree implied revenue per user | about $1 a year per user (**estimate**: $55.5M / ~50-70M users), so a low single-digit % of users pay | arithmetic on the two rows above |
| Beacons users | 2M+ (May 2024); Later about 7M | [TechCrunch, 2024-05-22](https://techcrunch.com/2024/05/22/linktree-surpasses-50m-users-rolls-out-beta-social-commerce-program/) |
| Stan | 80k-85k active creators (Stan's own figure; Contrary: 85k as of Aug 2026); ARR ~$40M Apr 2026 (**Sacra estimate**); $5M seed only | [Contrary Research](https://research.contrary.com/company/stan), [Sacra](https://sacra.com/c/stan/) |
| Creators worldwide | 303M (Adobe/Edelman, ~9,000 surveyed, May 2022) | [Adobe newsroom, 2022-08-25](https://news.adobe.com/news/news-details/2022/adobe-future-of-creativity-study-165m-creators-joined-creator-economy-since-2020) |
| Creators worldwide | "over 200 million" (Linktree estimate, 2022) | [TechCrunch, 2022-04-20](https://techcrunch.com/2022/04/20/linktree-creator-economy-report-research/) |
| Creator economy size | $250B (2023) to $480B by 2027 (Goldman Sachs; page returned 403, read via search snippet) | [Goldman Sachs Insights](https://www.goldmansachs.com/insights/articles/the-creator-economy-could-approach-half-a-trillion-dollars-by-2027) |
| YouTube payouts | $70B to creators, artists and media companies Jan 2021-Dec 2023 | [Fortune, 2024-02-06](https://fortune.com/2024/02/06/youtube-ceo-neal-mohan-letter-creators-payout/) |
| Influencer marketing spend | ~$32-33B in 2025 (Influencer Marketing Hub via Statista); $40.5B 2026 (Mordor forecast) — sources disagree on the base | [Statista](https://www.statista.com/statistics/1092819/global-influencer-market-size/), [Mordor](https://www.mordorintelligence.com/industry-reports/influencer-marketing-market) |

Takeaway: Linktree proves people adopt a free link page in the tens of millions, but at roughly $1 of revenue per user a year,
almost all of them never pay. The payers are the creators who earn.

### What creators earn

| Figure | Source |
|---|---|
| 67% earn under $10k a year from creating; 62% say it isn't their main income (5,095 creators, 100 regions, May-Jun 2026) | [TheWrap on CreatorIQ "State of Creators 2026", 2026-08-11](https://thewrap.com/media-platforms/tv/creators-annual-salary-2026-study), [Marketing Dive](https://www.marketingdive.com/news/creator-fit-beats-follower-count-for-brands-heres-the-numbers-say/828421/) |
| 46% of videomakers rely on brand deals for most income; 35% name inconsistent brand deals as the top barrier; over half saw brand-deal pay flat or barely up 2025 to 2026 | [Tubefilter, 2026-08-16](https://www.tubefilter.com/2026/08/16/creators-rely-on-brand-deals-but-worry-about-the-tension-between-sponsors-and-viewers-and-just-15-say-they-fully-trust-sponsored-content-from-other-creators/) |
| Full-time: 46% under $1k a year, 12% over $50k. Part-time: 68% under $1k, 3% over $50k. 67% never did a brand deal (9,576 Linktree users, 2021 data) | [Linktree 2022 Creator Report](https://linktr.ee/creator-report/) |
| Top 10% of creators got 62% of creator payment volume; only 11% of 300 surveyed earn six figures (late 2025) | [CreatorIQ creator compensation (search summary)](https://www.creatoriq.com/blog/creator-compensation-report-hbbip) — **not opened directly** |

Takeaway: price for the creator who already has brand deals or sales. A sub-$10k creator will stay free; that is fine
because a free creator costs Porch pennies a month (model above).

### How brands vet creators (the case for per-post stats and a verified media kit)

| Figure | Source |
|---|---|
| Brands rank suitability first, content performance second, follower count eighth (last) | [Marketing Dive on CreatorIQ 2026](https://www.marketingdive.com/news/creator-fit-beats-follower-count-for-brands-heres-the-numbers-say/828421/) |
| ANA marketers (78 answered, Jun-Jul 2026): measurement hardest step for 67%; vetting rated important by 97%; ANA recommends URL tagging to track clicks | [PPC Land on the ANA study](https://ppc.land/ana-finds-67-of-marketers-call-influencer-measurement-the-hardest-step/) |
| Over 50% of marketers spend 30 minutes or less vetting each influencer; 81.2% review content by hand (EMARKETER/Viral Nation, n=117, Jun 2025) | eMarketer page returned 403; figures via [search summary of eMarketer](https://www.emarketer.com/content/faq--importance-of-creator-vetting-brand-safety) — **signal** |
| Fake or bot followers are 56.5% of reported fraud and quality issues (Influencer Marketing Hub 2026) | via search summary of [Influencer Marketing Hub](https://influencermarketinghub.com/) — **signal, vendor data** |

Takeaway: a media kit whose numbers come from Porch's own click data (which post sent how many people, by app) answers
the measurement gap brands name. "Verified" must mean Porch measured it, not the creator typed it.

### What creators complain about (signals, not representative samples)

| Tool | Rating | Recurring complaints | Source |
|---|---|---|---|
| Linktree | Trustpilot 4.0, 7,192 reviews, 9% one-star | Design changed after cancelling ("hold your design HOSTAGE", 2026-12-11); billed after trial with no email, refund refused under 72-hour rule (2026-12-22); an Intercom data incident notice (2026-12-28); login problems; unanswered chats | [Trustpilot](https://www.trustpilot.com/review/linktr.ee) |
| Linktree | G2 4.6 (97), Capterra 4.4 (107) | Detailed and all-time analytics need a higher plan, even some Pro users; limited free customisation; "expensive" | [G2](https://www.g2.com/products/Linktree/reviews), [Capterra](https://www.capterra.com/p/229171/Linktree/reviews/), [GetApp](https://www.getapp.co.uk/software/2047320/linktree) (search summaries) |
| Beacons | Trustpilot 1.9, 43 reviews, 77% one-star (unclaimed profile) | No support reply; branding still shown on paid plans, $30/mo to remove the logo; payouts pending over a year; domains bought through Beacons not owned by the user; surveys to cancel, can't downgrade | [Trustpilot](https://www.trustpilot.com/review/beacons.ai) |
| Stan | Trustpilot 4.6, 2,252 reviews, 5% one-star | Affiliate payouts stuck "Available soon" for weeks (Nov-Dec 2026); support emails unanswered | [Trustpilot](https://www.trustpilot.com/review/stan.store) |

App Store review pages could not be fetched (404 on the listing URL); not covered.
These match `docs/plan.md`'s complaint table and add one: **domain ownership** (Beacons). Porch's own-domain feature should
let the creator bring a domain they registered themselves, never hold it.

### Free-to-paid conversion and churn benchmarks

| Benchmark | Value | Source |
|---|---|---|
| Freemium self-serve | 3-5% good, 6-8% great (1,000+ products, conversion within 6 months, Aug 2023) | [Lenny's Newsletter](https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion) |
| Free trial | 8-12% good, 15-25% great | same |
| All models, median | 8%; freemium bimodal (25% of products under 2.5%, 25% at 10-15%); B2C/hybrid lower than B2B (200 products, Jan 2026) | [ChartMogul Conversion Report](https://chartmogul.com/reports/saas-conversion-report/) |
| OpenView 2020 | median freemium ~7%, trial ~14% (older) | [OpenView](https://openviewpartners.com/blog/your-guide-to-product-led-growth-benchmarks/) via search summary |
| SaaS with ARPA under $10/month | only 2.7% exceed 100% net retention; 5.3% exceed 85% gross retention; sharp drop in months 11-12 from annual churn (2,100+ companies, 2022 data) | [ChartMogul Retention Report 2023](https://chartmogul.com/saas-retention-report/) |
| Consumer annual subscriptions | year-1 retention median 28%; low-priced annual plans 36% (top quartile 53%) vs high-priced 23%; 35% of annual cancellations happen in month 1; only ~5% of cancelled annual subscribers come back | [RevenueCat State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/) (115k apps; mobile apps, not web SaaS) |

Takeaway for the model: plan on **2-4% paid** (Linktree's ~$1/user implies low single digits at scale; B2C converts lower than
benchmarks) and **60-75% annual renewal** for a cheap annual plan (ChartMogul's sub-$10 top quartile is ~63-65%; RevenueCat's
mobile numbers are lower). Both are estimates built from the rows above.

## Part B: vendor pricing (sourced)

| Vendor | What matters to Porch | Source |
|---|---|---|
| Vercel Hobby | "You shall only use the Services under a Hobby plan for your personal or non-commercial use." A product with sign-ups and a paid plan must be on Pro | [Vercel terms §4](https://vercel.com/legal/terms) |
| Vercel Pro | $20/mo platform fee with 1 deploying seat and $20 usage credit; extra seats $20; includes Flat Rate CDN's lowest tier (1M CDN requests, 1 TB) | [Pro plan docs](https://vercel.com/docs/plans/pro-plan) |
| Vercel Flat Rate CDN | $20/mo: 10M requests, 50 TB; $100: 50M; $300: 150M; past that, on demand next cycle | [Flat Rate CDN](https://vercel.com/docs/pricing/flat-rate-cdn) |
| Vercel on demand | CDN requests $2.00-$3.20 per 1M; data $0.15-$0.35/GB; origin transfer $0.06-$0.43/GB; invocations $0.60 per 1M; active CPU from $0.128/h; memory from $0.0106/GB-h | [Regional pricing](https://vercel.com/docs/pricing/regional-pricing), [Pricing docs](https://vercel.com/docs/pricing) |
| Vercel custom domains | Pro: unlimited per project (soft limit 100,000), SSL issued automatically, no per-domain fee listed; domain API 100 adds an hour | [Multi-tenant limits](https://vercel.com/docs/multi-tenant/limits) |
| Neon Free | 100 CU-hours per project a month, 1 GB storage per project (20 GB total), scales to zero after 5 min (can't be turned off) | [Neon pricing](https://neon.com/pricing) |
| Neon Launch | $0.106 per CU-hour, storage $0.35/GB-month, 500 GB egress included, no minimum | same |
| Neon Scale | $0.222 per CU-hour, same storage price, configurable scale to zero or always on | same |
| Resend transactional | Free 3,000/mo (100 a day); Pro $20 for 50k, $35 for 100k; Scale $90-$1,150; overage $0.90-$0.46 per 1,000 | [Resend pricing](https://resend.com/pricing) |
| Resend marketing | priced by contacts: Free 1,000; $40 for 5k; $450 for 100k; $650 for 150k | same |
| Stripe cards (US) | 2.9% + 30c; +1.5% international card; +1% currency conversion; $15 per dispute | [Stripe pricing](https://stripe.com/pricing), [local payment methods](https://stripe.com/pricing/local-payment-methods) |
| Stripe Billing | 0.7% of subscription volume | [Stripe pricing](https://stripe.com/pricing) |
| Stripe Tax | Basic 0.5% per transaction; Complete from $90/mo | same |
| Stripe Managed Payments | +3.5% per transaction as merchant of record (tax in 80+ countries, disputes); Checkout only | [Managed Payments pricing](https://stripe.com/managed-payments/pricing) via search summary |
| Stripe Connect | If Stripe handles pricing: no platform fees. If the platform does: $2 per monthly active account + 0.25% + 25c per payout; instant payouts 1% | [Connect pricing](https://stripe.com/connect/pricing) |
| Domains | .com wholesale $10.26 to $10.97 from 2026-11-01, plus $0.20 ICANN fee; Cloudflare sells at cost with no markup; Vercel Pro gives one free first-year domain on 16 TLDs | [Domain Name Wire, 2026-04-23](https://domainnamewire.com/2026/04/23/breaking-verisign-raising-wholesale-com-prices/), [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/), [Vercel Pro](https://vercel.com/docs/plans/pro-plan) |
| Google Web Risk | Lookup API free for 100,000 calls a month, then $0.50 per 1,000 | [Web Risk pricing](https://cloud.google.com/web-risk/pricing) (search summary) |

## Competitor prices

| Tool | Plans (monthly / billed annually) | Fee on sales | Custom domain | Logo removal | Stats | Source |
|---|---|---|---|---|---|---|
| Linktree | Free; Starter $9 / $7 ($84/yr); Pro $17 / $14 ($168/yr); Premium $35 / $30 ($360/yr) | Free 12%, Starter 9% (third-party); Pro and Premium 0% | **None on any plan** | Pro and up | history: Free 28 days, Starter 90, Pro 365, Premium lifetime + CSV | Prices: [elev8or, read of linktr.ee/s/pricing on 2026-11-01](https://www.elev8or.io/blog/bio/linktree-pricing) (Linktree's page didn't render for me); [no custom domains](https://linktr.ee/help/articles/6571689-can-i-change-the-linktree-url-to-a-custom-domain); [paid features](https://linktr.ee/help/en/articles/5434140-an-overview-of-paid-features-available-on-linktree) |
| Beacons | Free; Creator $10 / $100 yr; Creator Plus $30 / $300 yr; Creator Max $100 / $1,000 yr | Free and Creator 9%; Plus and Max 0% | Creator (free first year) | Creator Plus ($30) | — | [Beacons help centre](https://help.beacons.ai/en/articles/4695681) |
| Stan | Creator $29 / $300 yr; Creator Pro $99 / $948 yr; 14-day trial, no free plan | 0% (processing only) | not stated | — | — | [Stan blog, updated 2026-07-22](https://stan.store/blog/stan-store-pricing/) |
| **Porch** | Free; **$29/yr** ($2.42/mo) | none, ever | yes | yes | 30 days free, 12 months paid; which post sent people free | `docs/plan.md` |

Note on the brief's ranges: Beacons' top plan is now $100/mo ($90 in older third-party reviews); Stan's annual is $25 and $79 a month.

## Pricing recommendations (reasoning, not sourced)

1. **$29/yr covers infra at any realistic size, but not a company at 1k creators.** At 1k creators break-even is 3.6% paid on
   infra alone and ~12% once a modest fixed overhead is counted (model). Plan on 2-4% paid. So R3's money case needs ~10k
   creators or a higher price; it is not a reason to skip R3, it is a reason not to expect it to pay the owner early.
2. **Too cheap reads as "will it be here next year?"** The top complaint the plan answers is shutdowns. A $29/yr product from an
   unknown maker invites exactly that doubt, and the ChartMogul data says sub-$10 ARPA businesses rarely retain well.
   Counter-signal: RevenueCat finds low-priced annual plans retain *better* (36% vs 23% year 1). Both point the same way:
   keep it **annual-only and cheap, but not the cheapest number on the page**.
3. **Suggested list price: $39-$48/yr, with $29 as a founding price locked for early creators** (the prepay gate in the plan).
   $48/yr is still under a third of Linktree Pro ($168/yr) and half of Beacons Creator ($100/yr), and Linktree can't match the
   domain at any price. Each $10 added is +$9.59 net per paid creator a year (after the 4.1% variable Stripe fees), which at
   1k creators and 3% paid moves the year by ~$290; at 10k, by ~$2,900.
4. **Future Pro ($8-10/mo or $80-90/yr):** price annual-first; $90/yr nets $86.01 vs $9/mo netting $8.33. Watch email:
   fan email is the only feature whose cost grows with the creator's audience. A creator mailing 1,000 fans four times a month
   is ~4,000 sends: ~$2.80-$3.60/mo on Resend's per-email rates, or ~$4.30/mo per 1,000 contacts on its marketing tier.
   That is a third to a half of a $9 plan, so include a contact cap (e.g. 1,000) and charge per extra 1,000.
5. **Selling with no platform fee costs Porch nothing** if the creator's own Stripe account is used and Stripe handles pricing
   (no Connect fees). Avoid the "platform handles pricing" option ($2 per active account a month) unless there's revenue to cover it.
6. **Verified media kit** fits the brand-side evidence (measurement is the hardest step; follower count ranks last). It costs
   almost nothing to build from data Porch already stores, so it is the strongest Pro feature per dollar of cost.
7. **Team/agency tier:** Linktree's Enterprise page targets agencies managing many pages with custom pricing; a per-page
   price (e.g. $29-48 per page a year, billed to one card) keeps the economics identical to the solo plan. Estimate, untested.
8. **Tax:** Stripe Tax Basic (0.5%) is the cheap path but leaves registrations and filing with the owner; Managed Payments
   (+3.5%) takes the whole job for $0.87 more per $29 sale. Ask the accountant which one, before R3 (the plan already lists this).
