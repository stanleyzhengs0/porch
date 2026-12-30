# The data to add

For the builder, not a migration. Today's tables are in [`src/db/schema.ts`](../../src/db/schema.ts). Each story adds only its own columns, through `drizzle-kit generate`.

**The isolation rule, unchanged.** Every table about a page has a non-null `profile_id`. Every function in `src/db/index.ts` takes the
profile's id first and filters or writes by it; a second id (a link, a post) is always matched together with it. The id comes from the
session (`profileOfUser`) or the address (`profileByHandle`, `profileByDomain`), never from a form. Each new export and table gets its case in
`isolation.test.ts`. **"Exempt"** below means it is listed there with its reason.

## Changed tables

| Table | Add or change | Isolation | Release |
|---|---|---|---|
| `profiles` | `user_id` (unique, references `users`; null only for the first page until the owner's next sign-in ties it), `show_about` (default true), `created_at`, `suspended_at`, `deleting_at`; `handle` references `handles.name`; `portrait` becomes `image_id` (null: no photo). R4: `theme` limited to the five names. R5: `video_id`, `video_kind`, `video_title`, `video_visible`, `signup_on`, `signup_title` | By `id` | R2, R4, R5 |
| `links` | `deleted_at` (kept for undo and for "Deleted links"), `safe_checked_at`; index on `profile_id` (#32). R4: `starts_at`, `ends_at` (instants, not local times), `checked_at`, `check_state` (ok, broken, unknown), `check_reason`, `first_failed_at`, `fine_url` (the address "It's fine" was said about) | `profile_id` and `id` together | R2, R4 |
| `hits` | `link` (text) becomes `link_id` (integer, references `links`); R2: `post_id` (references `posts`); R3: `app` (Instagram, TikTok…, or null). `source` stays the referring host, or "QR code". Still no IP, no user agent | `profile_id`; the link and post must belong to it, in the same statement | R2, R3 |
| `users` | `email_bounced_at` | Exempt: a login, reached only by its own session | R2 |

## New tables

| Table | Columns | Isolation | Release |
|---|---|---|---|
| `handles` | `name` (primary key, lowercase), `profile_id`, `created_at`. Every name a page has or had, current one included | Reads by `profile_id`. `profileByHandle(name)` is exempt: it finds a page, it returns only its id and current handle | R2 |
| `retired_handles` | `hash` (primary key; HMAC of the name with `HANDLE_HASH_KEY`), `retired_at`. Written in the same transaction that deletes the account; a claim inserts its name first, then looks here | Exempt: holds no one's data, answers only yes or no | R2 |
| `images` | `id` (random uuid, primary key), `profile_id`, `bytes`, `width`, `height`, `created_at` | Written by `profile_id`. Reading by `id` is exempt: a photo is public, its name can't be guessed | R2 |
| `verification_tokens` | Auth.js's shape: `identifier`, `token` (hashed), `expires`. An email change uses `identifier` = `change:{userId}:{new email}` | Exempt: Auth.js's, has no page | R2 |
| `notices` | `id`, `profile_id`, `kind` (hold, warning, pause, refused address), `part` (link, photo, text, video, signup, or null), `link_id`, `rule`, `note`, `found_by` (visitor, check, us), `created_at`, `fix_by`, `said_fixed_at`, `lifted_at`, `appeal`, `appealed_at`, `answer`, `answered_at` | `profile_id`. A page reads its open ones; the operator's list is exempt (below) | R2 |
| `reports` | `id`, `profile_id`, `reason`, `details`, `reporter_email`, `created_at`, `closed_at`, `outcome` | `profile_id`. **Never returned to the page's owner**, download included | R2 |
| `sent_emails` | `profile_id`, `key` (what it was about, such as `renewal:{period end}:30`), `kind`, `sent_at`, `failed_at` (null once it went; while it is being sent, 5 minutes ahead, so one cut off midway goes again); unique on (`profile_id`, `key`). No body: sign-in links must not sit in a table | `profile_id`. Sign-in emails have no page and aren't recorded | R2 |
| `rate_limits` | `day` and `key` (what, the hour or "day", and a hash of the address or network with that day's random salt), primary key together; `count`; `salt` (only on the row keyed `salt`) | Exempt: no page. The day's salt and rows go the next day | R2 |
| `subscriptions` | `profile_id` (primary key), `stripe_customer_id`, `stripe_subscription_id` (both unique), `status`, `period_end`, `renews`, `last_paid_at`, `grace_until`, `disputed_at`, `given_until`. Terms agreed to and when live on the Stripe subscription, so they outlast the account | `profile_id`. `profileByStripeId` is exempt: used only after a signed message | R6 |
| `stripe_events` | `id` (primary key), `received_at` | Exempt: only "have we seen this" | R6 |
| `posts` | `id`, `profile_id`, `tag`, `name`, `created_at`, `deleted_at`; unique on (`profile_id`, `tag`). `qr` isn't a row; it's a reserved tag on every page | `profile_id`; a tag means nothing without its page | R2 |
| `domains` | `profile_id` (primary key: one each), `name`, `token` (random, for the TXT record), `state`, `verified_at`, `missing_since`, `checked_at`, `removing_at`. `name` is unique **only among verified rows**, so an unproved claim blocks nobody | `profile_id`. `profileByDomain(host)` is exempt: verified rows only, returns the page's id | R6 |
| `signups` | `id`, `profile_id`, `email` (null once they leave), `email_hash`, `agreed` (the words shown), `created_at`, `confirmed_at`, `left_at`, `token` (hashed); unique on (`profile_id`, `email_hash`) | `profile_id`. Confirming and leaving look up by the token's hash: exempt, touches that one row | R5 |

## The operator

The desk needs to see every page's reports, so its functions can't take one profile first. They live together at the end of `src/db/index.ts`, named
`desk…`, and are exempt as a group with one rule of their own, tested: each is called only from `src/app/ops/`, and each page and action there checks
`owner()` first (OPS-1). Anything that changes one page still takes its `profile_id` first.

## Deleting an account, in order

1. In one transaction: set `deleting_at` (the page answers 404 from here), end every session.
2. End the subscription at Stripe and remove the domain at Vercel, if there are any. Already gone counts as done.
3. In one transaction: write the names' hashes to `retired_handles`, delete every row with the `profile_id`, the page, then the user.

If step 2 fails the daily job repeats it from there. Backups keep copies for Neon's history window
([6 hours free, up to 7 or 30 days paid](https://neon.com/docs/introduction/history-window)); E17 and S23 must state the window actually set. `reports` about a deleted page go with it (lawyer: whether any must be kept).

## What is kept, and how long

One file of constants, read by the daily job and by the privacy page's test (LAW-1).

| Data | Kept |
|---|---|
| Visits and taps | 13 months |
| Deleted links and posts | Until their last visit is gone |
| Unconfirmed sign-ups | 7 days |
| Confirmed sign-ups | Until the person leaves or the creator removes them. After leaving, only a hash stays, so an old import can't add them back |
| Closed reports and lifted notices | 12 months |
| Sent-email records, Stripe message ids | 13 months, 90 days |
| Sign-in tokens, rate limits | One hour, one day |
| Everything else | Until the account is deleted |
