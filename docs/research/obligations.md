# Growing past a page of links: legal and technical obligations

Research for Porch (working name; maybe "Outro"). Stack: Next.js 16 on Vercel, Neon Postgres, Auth.js, Resend, Stripe. Owner: a New Jersey LLC. Users can be anywhere. Promise to visitors: no cookies, no IP stored, no third-party trackers.

Every source was read on **2026-12-28** unless marked otherwise. This is research, not legal advice. "Needs a lawyer" means exactly that.

**Source caveats.** EUR-Lex, the Federal Register, the CRTC, Justice Canada and the ICO blocked automated reading this session. EU law was read from legislation.gov.uk's copy of the adopted text (EU Directive 2019/882; UK GDPR) and springlex.eu's copy of the DSA (a mirror of OJ L 277, 27.10.2022, not an official site). US regulations were read from eCFR's renderer. CASL could not be read from a primary source, so the CASL section is **unverified** and must be checked before you rely on it.

## Summary

| Layer | What we must build | What we must buy/sign up for | Legal must-dos | Needs a lawyer? | Rough effort |
|---|---|---|---|---|---|
| **SEE** (per-post attribution) | Per-post short links (`/p/abc12` → creator page), server-side counter keyed by link and day, Referer origin parsing, a UTM passthrough | Nothing new | Keep counts aggregate. No per-visitor IDs in links. Update the privacy notice. | **Yes, for EU/UK**: the EDPB treats identifiers in links as an ePrivacy Art 5(3) "access", even with no cookies | 1–2 weeks |
| **KEEP** (fan emails, creators email fans) | Double opt-in signup, consent log, one-click unsubscribe (RFC 8058), suppression list, bounce/complaint webhooks, a per-creator send limit, a physical-address field, abuse kill switch | Resend paid plan (Pro $20+, Marketing $40+/5k contacts), DMARC monitoring | CAN-SPAM; GDPR/UK GDPR consent and records; PECR; CASL; Gmail/Yahoo bulk sender rules; DPA with creators (we are a processor) | **Yes**: the controller/processor split, the DPA, the terms of service | 4–6 weeks |
| **EARN** (tips, downloads, bookings) | Stripe Connect onboarding (Accounts v2), direct charges, webhooks, file delivery for downloads, refund UI | Stripe Connect (Stripe-handled pricing has no platform fee); Stripe Tax optional for creators | Get Stripe's review (creator tips and digital goods are "restricted"); content rules; refund policy; tax liability analysis | **Yes**: marketplace-facilitator tax, money transmission (avoid by using direct charges), ToS | 3–5 weeks |
| **PROVE** (media kit with verified stats) | OAuth to Instagram/TikTok/YouTube, a nightly pull of stats, "verified on {date} from {API}" stamp, hand-typed numbers labelled "self-reported" | Meta app review (Advanced Access), TikTok app review, Google OAuth verification | Never call a number "verified" unless we pulled it from the platform. FTC Act §5 and 16 CFR 465.8 (fake influence indicators) | Maybe: the claim wording | 3–4 weeks (mostly app review wait) |
| **TEAMS** (agencies) | Organisations, roles (owner/admin/editor/viewer), per-creator grants, audit log, revoke, "agency can't see fan emails unless granted" | Nothing new | Agencies become sub-processors or separate controllers; creator consent to the grant | Yes, for the DPA wording | 2–3 weeks |
| **Cross-cutting** | Age gate, DMCA/DSA notice form, accessibility to WCAG 2.2 AA, abuse reporting | DMCA agent ($6 per 3 years) | COPPA (13+), DMCA agent, DSA Art 16 notice-and-action, ADA Title III exposure, EU and UK representative questions | **Yes**: DSA Art 13 EU legal representative, UK GDPR Art 27 | 1–2 weeks plus legal |

## The riskiest findings

1. **"No cookies" does not mean "no consent" in the EU.** The EDPB's final Guidelines 2/2023 (v2.0, 16 Oct 2024) say tracking links are covered by ePrivacy Art 5(3): "the collection of identifiers provided through such tracking mechanisms constitutes a 'gaining of access'" (para 51), and they name affiliate and traffic-source links as the example (para 49). They also say IP-based tracking can fall under Art 5(3) (paras 54–55). A per-post link identifies a post, not a person, so an exemption may apply. That is an argument for a lawyer, not a settled point. [EDPB Guidelines 2/2023 v2.0](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
2. **One bad creator can shut down email for everyone.** Resend: "Your complaint rate must be lower than 0.08%… your account may be shut down without warning." With one shared Resend account, one tenant "can affect deliverability for all tenants… In severe cases, the entire account may be suspended." [Resend AUP](https://resend.com/legal/acceptable-use), [Resend multi-tenant guide](https://resend.com/docs/knowledge-base/setting-up-resend-for-multi-tenants). Under CAN-SPAM, "you can't contract away your legal responsibility." [FTC CAN-SPAM guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)
3. **Stripe lists our exact model as restricted.** Its list names "Platforms that host or distribute third-party content" whose users "Receive content-related tips" or "Sell exclusive content or digital goods". Adult content is prohibited. Get Stripe's approval before building EARN. [Stripe restricted businesses](https://stripe.com/legal/restricted-businesses)
4. **The charge type decides who pays for chargebacks.** With destination charges, refunds and disputes debit *our* balance. With direct charges they debit the creator's. Choose direct charges with `losses_collector: stripe` and Stripe takes KYC and negative-balance liability. [Stripe charges](https://docs.stripe.com/connect/charges), [Stripe risk](https://docs.stripe.com/connect/risk-management)
5. **A "verified" label we can't back up is a deception risk.** 16 CFR 465.8 bans selling or *distributing* fake follower and view counts that one "knew or should have known" were fake. Showing hand-typed numbers under a "verified" label invites an FTC Act §5 claim. [16 CFR 465 (eCFR)](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465)
6. **EU users bring an EU legal representative requirement, with no small-company exemption.** DSA Art 13: non-EU providers offering services in the Union "shall designate, in writing… a legal representative." Art 19 exempts micro and small *online platforms* from Section 3 only. Art 16 notice-and-action (Section 2) still applies to every hosting service. Needs a lawyer before EU launch. [DSA Art 13](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-13/), [Art 16](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-16/), [Art 19 (search result quoting text)](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-19/)

---

## 1. SEE: per-post attribution

### What the apps actually send

| Source | What reaches our server | Primary source | Confidence |
|---|---|---|---|
| Any modern browser, cross-site HTTPS→HTTPS | `Referer` with the **origin only** (e.g. `https://l.instagram.com/`), no path or query. The default policy is `strict-origin-when-cross-origin`. | [MDN Referrer-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy) | High (MDN documents the browser standard) |
| Facebook (and Meta's link shim generally) | Outbound clicks go through a link shim (l.facebook.com / lm.facebook.com). Its purpose is to tell sites "the traffic is from Facebook" without the exact page. | [Facebook Engineering, 2012](https://engineering.fb.com/2012/09/14/security/a-faster-better-link-shim/) | Medium: the post is from 2012. That Instagram uses `l.instagram.com` the same way was **not confirmed** from a Meta doc. |
| YouTube | Channel profile links (up to 14), long-form descriptions and comments (after advanced features), end screens and Related Video in Shorts are clickable. **URLs in Shorts descriptions and comments are not clickable.** | [YouTube Help 13748639](https://support.google.com/youtube/answer/13748639?hl=en) | High for placement. The `youtube.com/redirect?q=` wrapper is described only by third parties: **unverified**. |
| TikTok, X, Instagram in-app browsers | No primary doc found on Referer behaviour. | none | **Unknown**: measure it |
| Safari Private Browsing (and "All Browsing" if the user turns it on) | Known tracking parameters are stripped before the request is sent. Campaign-attribution parameters are kept: "Safari allows such parameters to pass through." `document.referrer` is hidden from scripts cross-site. | [WebKit, Private Browsing 2.0, 16 Jul 2024](https://webkit.org/blog/14795/private-browsing-2-0/) | High for Private Browsing. Mail and Messages behaviour is only in press reports: **unverified**. |

### What this means for the build

- **Referer alone tells us the app, at best, never the post.** Origin-only referrers plus link shims mean the server sees "instagram" and never which post. Some in-app browsers may send nothing.
- **Per-post links are the only reliable signal.** Give each post its own path: `porch.link/ana/p/k3x9` → 302 to the page, counter += 1 for (link, day). A path, not a query string, survives Safari's parameter stripping and any app that drops query strings. Keep `utm_*` passthrough for creators who already use it. WebKit says campaign parameters pass, but that is WebKit's list and can change.
- **Count without cookies or IPs.** Increment `(link_id, date, referrer_origin, country_from_edge_header)` server-side. Store no IP and no visitor ID. "Uniques" are not possible honestly without some identifier. Report **clicks**, not people, and say so in the UI.
- **Bots inflate counts.** Filter known crawler user agents (link-preview bots from iMessage, Slack, X and others fetch URLs) and HEAD requests. We still never store the UA.
- **EU/UK legal check (needs a lawyer).** See risky finding 1. Our position: the link ID names a post, is the same for every viewer and identifies no one, so no "information about the user" is gained. The EDPB's paras 49–51 are broad enough that this needs a written opinion before we claim "consent-free" in the EU.

## 2. KEEP: fan emails and creator newsletters

### Who is who

- **The creator is the controller** of their fan list: they decide to collect and mail it. **We are the processor** and must work under an Art 28 contract. It must say we process "only on documented instructions from the controller", keep staff to confidentiality, apply Art 32 security, use sub-processors (Resend, Neon, Vercel) only with the creator's authorisation and flow the terms down, help with data-subject requests, delete or return data at the end, and allow audits. [UK GDPR Art 28](https://www.legislation.gov.uk/eur/2016/679/article/28) (the EU text is the same in substance). EDPB Guidelines 07/2020 on controller and processor (final, 7 Jul 2021) are the reference; their text was not read this session. [EDPB 07/2020 page](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-072020-concepts-controller-and-processor-gdpr_en)
- **We become a controller** for anything we do for ourselves: abuse detection, cross-creator analytics, using fan emails for Porch marketing. Don't do the last one. **Needs a lawyer** to draw this line in the ToS and DPA.
- **CAN-SPAM** puts the duty on the "sender" whose product is advertised. The creator is that sender, but "you can't contract away your legal responsibility", multiple parties can be liable, and the penalty is up to **$53,088 per email**. [FTC CAN-SPAM guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)

### Rules the product must enforce

| Rule | Source | Build |
|---|---|---|
| Consent must be provable: "the controller shall be able to demonstrate that the data subject has consented"; withdrawing must be as easy as giving | [UK GDPR Art 7](https://www.legislation.gov.uk/eur/2016/679/article/7) | Consent log row: timestamp, form wording version, creator, confirmation time. Not IP; the timestamp and confirmation are the proof. Double opt-in is not written in GDPR, but it is the practical way to prove consent (some EU courts expect it: **unverified**, needs a lawyer). |
| Children: the UK lets a child consent at 13+ (EU default 16, states may lower to 13; not read this session) | [UK GDPR Art 8](https://www.legislation.gov.uk/eur/2016/679/article/8) | Signup asks "I am 16 or older" for EU, 13+ elsewhere. Simplest: 16+ everywhere. |
| Ad identification, accurate headers, a physical postal address, opt-out honoured within **10 business days**, opt-out working for 30 days after sending | [FTC CAN-SPAM guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business) | Required "mailing address" field per creator (allow a PO box or registered private mailbox, so creators needn't publish a home address). |
| Gmail, all senders: SPF or DKIM, PTR, TLS, spam rate < 0.3% | [Google 81126](https://support.google.com/a/answer/81126) | We send from our domain or a verified subdomain via Resend |
| Gmail bulk (~5,000/day; **once a bulk sender, always one**): SPF **and** DKIM, DMARC (p=none OK), From aligned, one-click unsubscribe (`List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click`) and a visible link, honour within **48 hours**, aim < 0.1% spam. Stricter enforcement with rejections since **November 2025**. | [Google 81126](https://support.google.com/a/answer/81126), [Google FAQ 14229414](https://support.google.com/a/answer/14229414) | Our total across all creators counts. We will be a bulk sender. |
| Yahoo: SPF and DKIM, DMARC p=none minimum, one-click unsubscribe, honour within **2 days**, spam < 0.3% | [Yahoo sender best practices](https://senders.yahooinc.com/best-practices/) | Same build |
| Resend: explicit opt-in only, no purchased or scraped lists, unsubscribe honoured within **7 days**, **complaints < 0.08%**, **bounces < 4%** or "shut down without warning" | [Resend AUP](https://resend.com/legal/acceptable-use) | The tightest limit, so build to it. Per-creator complaint/bounce meters and auto-pause at about half the limit. |
| CASL (Canada): express or implied consent, sender identification, unsubscribe honoured within 10 business days. Applies to messages accessed from computers in Canada. | **Unverified**: CRTC and Justice Canada blocked automated reading. [CRTC FAQ](https://crtc.gc.ca/eng/com500/faq500.htm) | Double opt-in plus an identification footer plus unsubscribe covers the build side. **Check before launch.** |
| UK PECR for marketing email | **Not read**: ICO returned 403. [ICO page](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/) | Consent-based double opt-in should cover it (**unverified**) |

**Our privacy promise vs email:** no open-tracking pixels and no click-rewritten links. The EDPB (paras 47–48) treats email pixels as Art 5(3) access, and both would break the "no trackers" promise. Report delivered, bounced, complained and unsubscribed only.

### Resend: cost and set-up

- Pricing: transactional Free 3,000/mo (100/day), Pro $20 for 50k, Scale $90 for 100k with 1,000 domains. Marketing is priced by contacts: Free 1,000, Pro $40 for 5k up to $650 for 150k. Extra domains $20/mo per 100. Dedicated IP $30/mo on Scale. Monthly billing only. [Resend pricing](https://resend.com/pricing)
- Multi-tenant: Option A is one account with tenant domains verified by API and domain-scoped keys, with shared reputation. Option B is BYOK, one Resend account per tenant. Resend recommends sending from a subdomain and warming up new domains. [Resend multi-tenant guide](https://resend.com/docs/knowledge-base/setting-up-resend-for-multi-tenants)
- **Recommendation:** start with Option A, all mail from `news.porch.link` (our domain, our DMARC) with the creator's name in From and Reply-To set to the creator. Custom creator domains come later, as a paid feature. The AUP says nothing on reselling or sending for third parties: **ask Resend in writing** before launch.

## 3. EARN: tips, downloads, bookings

### Pick the account configuration

Stripe now steers new platforms to **Accounts v2** (or v1 with controller properties). Standard, Express and Custom are legacy. [Stripe account types](https://docs.stripe.com/connect/accounts), [Accounts v2 configuration](https://docs.stripe.com/connect/accounts-v2/connected-account-configuration)

| Setting | Option | Effect |
|---|---|---|
| `losses_collector` | **`stripe`** (recommended) | Stripe is liable for creators' negative balances and runs their risk. Managed Risk is available. KYC is Stripe's. |
| | `application` | We are liable. Stripe may hold reserves on our account and moves money from them after 180 days of negative balance. We do risk ops. |
| `fees_collector` | `stripe` | Stripe charges the creator directly. **Stripe issues the 1099-Ks.** |
| `dashboard` | `full` or `express` | KYC stays with Stripe in either case. KYC is ours only with `losses=application` **and** `dashboard=none`. |

Sources: [Accounts v2 configuration](https://docs.stripe.com/connect/accounts-v2/connected-account-configuration), [Stripe risk management](https://docs.stripe.com/connect/risk-management), [Stripe 1099 responsibility](https://docs.stripe.com/connect/tax-reporting)

**Charge type: direct charges.** The creator is the merchant of record. Refunds and disputes debit the creator's balance, and our optional `application_fee_amount` lands in our balance. Destination charges would put refunds, chargebacks and fees on **our** balance. [Stripe charges](https://docs.stripe.com/connect/charges), [Stripe risk management](https://docs.stripe.com/connect/risk-management)

### Fees

- **Stripe handles pricing** (fits a zero platform fee): no fees for the platform. Onboarding, payouts and 1099s are free. Instant Payouts 1%. Card processing from 2.9% + 30¢, paid by the creator. We can earn a revenue share "if you qualify as a Stripe platform partner". [Stripe Connect pricing](https://stripe.com/connect/pricing)
- **We handle pricing:** $2 per active account per month, 0.25% + 25¢ per payout, 1099s $2.99 IRS e-file, $1.49 state, $2.99 mail. [Stripe Connect pricing](https://stripe.com/connect/pricing). Don't pick this for a "zero fee" product.

### Tax

- **1099-K:** the federal threshold is **> $20,000 and > 200 transactions**. States differ: NJ $1,000, MA, MD and VA $600, IL $1,000 and 4 transactions. With `fees_collector: stripe`, Stripe issues them. [Stripe 1099-K states](https://docs.stripe.com/connect/1099-K), [Stripe 1099 responsibility](https://docs.stripe.com/connect/tax-reporting)
- **Sales tax/VAT on digital goods:** Stripe says liability "might be you or your connected account", depending on marketplace laws, and that its own SaaS/marketplace distinction "doesn't strictly correspond to the tax definition of marketplaces". Consult a tax advisor. **Needs a lawyer or tax advisor.** Direct charges with a creator-branded checkout point toward "software platform, creator liable", but US marketplace-facilitator statutes and EU deemed-supplier rules for digital services can still catch platforms. [Stripe Tax with Connect](https://docs.stripe.com/tax/connect)
- Stripe Tax: 0.5% per transaction no-code, or 50¢ per API transaction where registered. The creator pays if the creator is liable. [Stripe Tax pricing](https://stripe.com/tax/pricing), [Stripe Tax for software platforms](https://docs.stripe.com/tax/tax-for-platforms)

### What Stripe requires of us

- Our model is **restricted**: tips for content and digital-goods sales need Stripe's review. Adult content, gambling, "Sales of online traffic or engagement", "get rich quick" schemes, P2P money transmission and secondary NFT sales are prohibited. Our content policy must ban these and we must enforce it. [Stripe restricted businesses](https://stripe.com/legal/restricted-businesses)
- Stripe does KYC, AML, sanctions, MATCH checks and money-transmitter licensing. [Stripe risk management](https://docs.stripe.com/connect/risk-management). That is why we must never hold creators' money ourselves (no "balance" we pay out later). **Needs a lawyer** if any feature pools funds.
- Bookings that take a deposit for a future date carry credit risk (Stripe's own COVID-era hotel example). With `losses_collector: stripe` it is Stripe's call. Expect holds on new creators.

## 4. PROVE: media kit with verified stats

- **FTC Endorsement Guides (2023 revision):** the disclosure duty "rests with the influencer and the brand – not the platform". A platform's built-in disclosure tool is "no guarantee". Intermediaries that help make deceptive endorsements can share liability. Fake likes "are clearly deceptive". [FTC Endorsement Guides FAQ](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking). Build: a "paid partnership" label for links, as a convenience only. Don't promise it makes anyone compliant.
- **16 CFR 465.8:** selling, distributing, buying or procuring fake indicators of social media influence ("followers… views, plays, likes…") that one "knew or should have known" were fake, used to misrepresent influence for a commercial purpose, is unfair or deceptive. [16 CFR 465.1, 465.8](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465)
- **What "verified" honestly requires:** (a) we pulled the number by OAuth from the platform's API, (b) recently, with the date shown, (c) the account is the creator's own (the OAuth grant proves control), (d) the label says what it does not prove: the platform's own numbers may include bots. Hand-typed numbers get "self-reported".
- **What the APIs give:**
  - Instagram (Business or Creator accounts only): `views`, `viewers`, `profile_views`, media `total_interactions`. Some metrics are missing under 100 followers. Data is kept up to 90 days. Demographics (`follower_demographics_percentage`) are **not available with Instagram Login**, only with Facebook Login. Advanced Access (app review) is needed to serve accounts we don't own. [Instagram insights](https://developers.facebook.com/docs/instagram-platform/insights)
  - TikTok: `follower_count`, `likes_count`, `video_count` with scope `user.info.stats`. [TikTok user info](https://developers.tiktok.com/doc/tiktok-api-v2-get-user-info)
  - YouTube Analytics API: channel owners get viewing stats and audience breakdowns. Scopes were not read this session. [YouTube Analytics](https://developers.google.com/youtube/analytics)
- **What competitors do:** Beacons connects Instagram, TikTok, YouTube and Twitch and "refreshes supported stats" automatically. A third party says it uses Phyllo (**unverified**). [Beacons help](https://help.beacons.ai/en/articles/4704257). Nobody we found independently audits the numbers. "Verified" in the market means "pulled from the API".
- Our own click counts from SEE can go in the kit as "clicks from your page, counted by Porch", a number we can stand behind.

## 5. TEAMS: agencies managing creators

- **Legal shape:** when an agency edits a creator's page or reads fan emails, it acts for the creator, so it is the creator's processor (or our sub-processor, depending on the contract). Art 28 requires the controller's authorisation for sub-processors and flow-down terms. [UK GDPR Art 28](https://www.legislation.gov.uk/eur/2016/679/article/28). **Needs a lawyer** for the agency terms. The simplest model: the creator grants access, the agency accepts our agency terms, and the creator can revoke at any time.
- **Build (design, not law):** an `org` table; `membership(org, user, role)`; `grant(org, creator_page, scopes[])` with scopes `page.edit`, `stats.read`, `fans.read`, `fans.export`, `email.send`, `payments.view` (never `payments.payout`). Authorization is checked server-side on every query: no client-side hiding. Audit log of grants, exports and sends. Fan export and email send off by default for agencies. A creator sees every grant and can revoke it in one click.
- Payouts stay tied to the creator's own Stripe account. An agency's commission is the agency's own contract, not money we split. Splitting would need separate charges and transfers, which puts chargebacks on our balance. [Stripe charges](https://docs.stripe.com/connect/charges)

## 6. Cross-cutting

| Topic | Finding | Build / do | Source |
|---|---|---|---|
| **COPPA** | "Child means an individual under the age of 13." Covers services directed to children **or** with actual knowledge of collecting from under-13s. The amended rule was published 22 Apr 2025 (90 FR 16977); it is effective 60 days later and compliance is due one year after publication, i.e. **about 23 Jun 2025 and 22 Apr 2026** (dates computed from the publication date, not read as stated). It adds separate consent for third-party disclosure and a written data-retention policy. | Creators 18+ (Stripe needs adults anyway). Fan email signup 16+ checkbox. If we learn a fan is under 13, delete them. Don't market to children. | [16 CFR 312 (eCFR)](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312), [FTC press release, 16 Jan 2025](https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-finalizes-changes-childrens-privacy-rule-limiting-companies-ability-monetize-kids-data) |
| **ADA (US)** | DOJ (18 Mar 2022): ADA Title III covers the online goods and services of businesses open to the public. It points to WCAG with no fixed standard. | Build to WCAG 2.2 AA: themes must pass contrast, so check it in the editor and refuse failing themes. Alt text required on images. Keyboard and screen-reader checks. | [DOJ web guidance](https://www.ada.gov/resources/web-guidance/) |
| **European Accessibility Act** | Covers "e-commerce services" (Art 2(2)(f)), applying from 28 Jun 2025 (date from memory; the Commission page gives only the transposition deadline). **Microenterprises providing services are exempt** (Art 4(5)): fewer than 10 persons and turnover or balance sheet ≤ €2M (Art 3(23)). We are likely exempt now. Creators selling to EU consumers through our checkout may not be, and Stripe's hosted checkout carries part of that. | Build WCAG 2.2 AA anyway (same work as for the ADA). Revisit at 10 staff or €2M. | [EAA Ch. I](https://www.legislation.gov.uk/eudr/2019/882/chapter/I/adopted), [EAA Ch. II](https://www.legislation.gov.uk/eudr/2019/882/chapter/II/adopted), [Commission EAA page](https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en) |
| **DSA (EU)** | We host user content, so we are a hosting service, and Art 16 applies regardless of size: an electronic notice mechanism, notice fields (reason, URL, name and email, good-faith statement), confirmation of receipt, a decision "without undue delay" with redress info, and disclosure if automated. Art 19 exempts micro and small *online platforms* from Section 3 (except 24(3)). Art 13: a **written EU legal representative** for non-EU providers, with no size exemption. | A "Report this page" form meeting Art 16 fields (same form as DMCA). A statement of reasons on removals (Art 17; text not read this session). **Needs a lawyer** on Art 13 before we market in the EU. | [Art 16](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-16/), [Art 13](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-13/), [Art 19](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-19/) |
| **UK GDPR representative** | A non-UK controller or processor covered by Art 3(2) must designate a UK representative unless processing is occasional, low-risk and not large-scale special-category data. A fan email list processed continuously is probably not "occasional". | **Needs a lawyer**. EU GDPR Art 27 has the same structure (EU text not read this session). | [UK GDPR Art 27](https://www.legislation.gov.uk/eur/2016/679/article/27) |
| **DMCA agent** | Register online with the Copyright Office and publish the agent's contact details on our site. **$6** per designation. Expires after **3 years**, so renew. | Register before launch. Add `/legal/copyright` with the agent's address, plus a repeat-infringer policy. | [DMCA directory](https://www.copyright.gov/dmca-directory/), [DMCA FAQ](https://www.copyright.gov/dmca-directory/faq.html) |

## Build order this suggests

1. **SEE** first: cheapest, no new vendors, and it feeds PROVE. Get an EU/UK opinion on Art 5(3) in parallel.
2. **Cross-cutting basics** before any growth: DMCA agent, report form (DMCA and DSA), age rules, WCAG pass.
3. **KEEP** once the lawyer has the DPA/ToS. Our own subdomain, double opt-in, hard complaint caps.
4. **EARN** after Stripe confirms in writing that the restricted categories are approved. Direct charges, `losses_collector: stripe`.
5. **PROVE** after the Meta, TikTok and Google app reviews clear, which takes weeks, so file them early.
6. **TEAMS** last. It depends on the KEEP and EARN permission model.

## Open questions for a lawyer (one list)

1. ePrivacy Art 5(3): are per-post links and counting with no IP stored exempt from consent? Same for the UK under PECR reg. 6.
2. The controller/processor split, a DPA template for creators, and agency terms.
3. DSA Art 13 EU legal representative and UK/EU GDPR Art 27 representatives: when, and which providers.
4. Tax: is Porch a marketplace facilitator (US states) or a deemed supplier (EU/UK digital services) under direct charges?
5. CASL and PECR specifics (not read from primary sources this session).
6. Exact wording for "verified" stats.
7. A ToS content policy matching Stripe's restricted list, and a repeat-infringer policy.
