# Deploying Porch (the runbook)

The owner's steps, in order, from nothing to a live page on Vercel and Neon, then every deploy after it. Vercel's
Hobby plan is enough. The first live deploy is story #23; the domain is story #24. Every name below exists in the code
(`src/lib/deploy.test.ts` checks it).

## 1. Import the repository into Vercel

1. vercel.com → Add New → Project → Import `stanleyzhengs0/porch` from GitHub.
2. Framework: Next.js (detected). Leave the build command alone: `vercel.json` sets it to
   `npm run db:migrate && next build`, so every deploy migrates its own database first, and a deploy whose migration
   fails never builds, so it is never served.
3. Don't deploy yet if it offers to: the first build fails until step 2 gives it a database. That's fine; it changes nothing.

## 2. Connect Neon

Production's database is the Neon project `gentle-math-75007294` (already made). Link that project; don't create a new
one. Vercel's Storage → Connect Database → Neon creates a new Neon project, so don't use it here. Either:

- **The Neon-Managed integration** (preferred, [Neon's guide](https://neon.com/docs/guides/neon-managed-vercel-integration)):
  Neon Console → Integrations → Vercel → Add → Install from Vercel Marketplace, then in Vercel's Install Neon dialog choose
  **Link Existing Neon Account**. In Integrate Neon, pick the Vercel project `porch`, the Neon project
  `gentle-math-75007294`, its production branch (check its name first, step 6), the database and role → Connect.
  It sets `DATABASE_URL` for Production on that branch. For each preview deployment it makes a Neon branch
  `preview/<git branch>` and points that preview's `DATABASE_URL` at it, so a preview never reads or writes production's
  rows. Each preview branch is a copy of the project's **default** branch, which isn't always the production branch picked
  above: "Preview branches are always parented from your project's default branch, even when Production uses a different
  branch" ([Neon's guide](https://neon.com/docs/guides/neon-managed-vercel-integration)). If the two differ, previews show
  the default branch's data. Make production's branch the default (Neon Console → Branches) if you want previews to
  start from production's rows. It sets a few other names too. The app reads only `DATABASE_URL`.
  By default it also sets `DATABASE_URL` and DATABASE_URL_UNPOOLED in Vercel's **Development** environment. Leave both
  unused rather than removing them: Development here is your Mac's `.env.local` on local Postgres (step 4), nothing reads Vercel's
  Development values unless you `vercel env pull`, and Neon offers no switch for Development alone (its Disconnect stops
  the whole integration). Don't turn on its "Create a branch for your development environment" option either.
- **By hand**: the project → Settings → Environment Variables → `DATABASE_URL`, type **Secret**, one value per
  environment. Production gets the production branch's URL (step 6 shows how to get it without printing it). Preview gets
  a different database, never production's: a Neon branch made for previews (Neon Console → Branches → New branch), or a
  separate database. Previews then share that one database instead of a branch each.

Every build migrates the database its deploy uses (`vercel.json`), previews included. That's why a preview must never point
at production's: an unmerged branch's migration would land on production's schema.

Never put a Neon URL in a checkout's `.env.local` (Next loads it for every test server), and don't `vercel env pull` into one.

## 3. Make the two GitHub OAuth apps

github.com → Settings → Developer settings → OAuth Apps → New OAuth App, twice:

| App | Homepage URL | Authorization callback URL |
|---|---|---|
| Porch (production) | `https://<your domain>` | `https://<your domain>/api/auth/callback/github` |
| Porch (development) | `http://localhost:3000` | `http://localhost:3000/api/auth/callback/github` |

The domain isn't chosen yet: it is set in #24. Until then use the production `*.vercel.app` address Vercel shows for the
project, and change both of the production app's URLs to the domain in #24. In each app, copy the Client ID and generate a
client secret: they go in step 4. Auth.js serves the callback at `/api/auth/callback/github` on whatever origin the app runs. A preview has no callback of its own; signing in on a preview through production's app is
#23's (`AUTH_REDIRECT_PROXY_URL`).

## 4. Set every env var, per environment

Vercel: the project → Settings → Environment Variables. Development means your Mac's `.env.local` (`.env.example` lists the
names, with no values); Vercel's own Development environment isn't used.

| Variable | Development (`.env.local`) | Preview (Vercel) | Production (Vercel) |
|---|---|---|---|
| `DATABASE_URL` | `postgres://localhost:5432/porch_dev` (CLAUDE.md → Commands) | the integration's `preview/<git branch>` Neon branch, or your preview database; never production's (step 2) | the integration, on Neon's production branch (step 2) |
| `AUTH_SECRET` | `npx auth secret`, your own | a fresh `npx auth secret` | another fresh `npx auth secret` |
| `AUTH_GITHUB_ID` | the development app's Client ID (step 3) | the production app's Client ID | the production app's Client ID |
| `AUTH_GITHUB_SECRET` | the development app's client secret | the production app's client secret | the production app's client secret |
| `OWNER_GITHUB_ID` | `98123906` (step 5) | `98123906` | `98123906` |
| `PORCH_URL` | unset (falls back to `http://localhost:3000`) | unset | `https://<your domain>` (the domain is set in #24; until then the production `*.vercel.app` address) |
| `RESEND_API_KEY` | unset (the email stand-in, `PORCH_FAKES`) | unset | an API key from Resend → API Keys; the server won't start without it |
| `RESEND_WEBHOOK_SECRET` | unset | unset | the signing secret (`whsec_…`) of the Resend webhook that sends `email.bounced` to `/api/email/events`; the server won't start without it |
| `SUPPORT_EMAIL` | unset | unset | the address people write to for help, shown on the site; the server won't start without it |
| `HANDLE_HASH_KEY` | unset | unset | `openssl rand -hex 32`, once; the server won't start without it. **Never change it, and keep a copy**: names of deleted accounts would become claimable again |
| `PORCH_OPEN` | `1` to try sign-up, else unset (closed) | unset | `0` until sign-up opens (R3), then `1`; the server won't start without one of the two |
| `POSTAL_ADDRESS` | unset | unset | the postal address every email ends with, on one line; the server won't start without it |

Add `AUTH_SECRET`, `AUTH_GITHUB_SECRET`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `HANDLE_HASH_KEY` and a hand-set `DATABASE_URL` as type **Secret** (Vercel's former "Sensitive": write-only once
saved; [Vercel's docs](https://vercel.com/docs/environment-variables/sensitive-environment-variables)); the rest can be
**Config**. Nothing else needs setting:

- `AUTH_TRUST_HOST`: Vercel sets what Auth.js needs itself (Auth.js trusts the host when it runs on Vercel), and `next dev`
  doesn't need it. Only `next start` off Vercel (your own server, or the tests) needs `AUTH_TRUST_HOST=1`.
- `VERCEL_GIT_COMMIT_SHA` and `VERCEL_ENV`: Vercel sets them on every deploy once system variables are on. **Turn that on**,
  it isn't on by default: the project → Environment Variables → tick **Enable access to System Environment Variables**
  ([Vercel's docs](https://vercel.com/docs/environment-variables/system-environment-variables)). `/api/health` shows
  `VERCEL_GIT_COMMIT_SHA` as `commit` (`dev` where it's unset), the env check requires an `https://` `PORCH_URL` only where
  `VERCEL_ENV` is `production`, and Auth.js trusts the host only when it sees it's on Vercel.

The server checks these at start (`src/lib/env.ts`, from `src/instrumentation.ts`): a missing or malformed one stops it with
`Missing or invalid env: <names>` in Vercel's runtime logs (the names only, never a value). The build doesn't check them, so
the build passing says nothing about the env: step 8's `/api/health` does.

## 5. The owner's GitHub id

`OWNER_GITHUB_ID` is the only account let into the admin pages: `98123906`, from `gh api users/stanleyzhengs0 -q .id`. Unset or
wrong, nobody gets in (and the server won't start: it must be digits).

## 6. The first deploy and the first seed

1. Deploy: push to master, or the project → Deployments → Redeploy. The build migrates production's database.
2. Seed it once, from a checkout on your Mac, with production's URL for that one command only (never in a file, never
   echoed). First find the branch's name, since the root branch may be `main` rather than `production`:
   `neon branches list --project-id gentle-math-75007294` (it lists names, no connection strings). Then, with that name:
   `DATABASE_URL="$(neon connection-string <branch> --project-id gentle-math-75007294)" npm run db:seed`. It writes the first profile and its links from
   `src/config/porch.ts`; run again, it does nothing (once any profile exists), so it never overwrites what you've changed since.
   A database seeded before #52 holds the handle `stanley`: rename it rather than re-seed, with the same one-command URL,
   `psql "$(neon connection-string <branch> --project-id gentle-math-75007294)" -c "UPDATE profiles SET handle = 'stanleyzheng' WHERE handle = 'stanley'"`,
   then check `curl -s -o /dev/null -w "%{http_code}" https://<your domain>/stanleyzheng` prints `200`.
3. Before the seed, `/` shows the not-seeded state; after it, the page. Previews branched before the seed (from a default
   branch that is production's) are empty too:
   redeploy them, or open a new one.

## 7. How master's deploys wait for your approval

A merge to master builds a production deploy, but it goes live only when you promote it:

1. Once: the project → Settings → Environments → Production → Branch Tracking → turn off **Auto-assign Custom Production
   Domains** ([Vercel's docs](https://vercel.com/docs/deployments/promoting-a-deployment#staging-and-promoting-a-production-deployment)). Production
   deploys then build (and migrate) but don't take the production domains.
2. Each release: the project → Deployments → the new production deploy (its commit is master's) → open its own URL and run
   step 8's checks on it → ⋯ → **Promote**. Production's `/api/health` shows the old commit until you do.

The build runs the migrations before you promote, so for that while the live (old) version runs on the new schema. Hence the
rule, for every schema change: **stop reading a column in one release, drop or rename it in the next.** A migration that
drops or renames a column the live version still reads breaks the live site until you promote, and breaks Instant
Rollback (step 9) to any version that read it. Adding a table or a nullable column is safe in one step.

## 8. The checks after a deploy

On the deploy's URL (before promoting), then on production's after:

1. `curl -i https://<your domain>/api/health` answers 200 `{"ok":true,"db":"up","commit":"<sha>"}`, and `<sha>` is the
   commit you're deploying (`git rev-parse origin/master`). 503 `"db":"down"`: the database is unreachable (step 2's
   `DATABASE_URL`). A 500 or no answer: read the runtime logs for `Missing or invalid env`.
2. Sign in: `/login` → Continue with GitHub, as stanleyzhengs0 → you land on `/admin/stats`.
3. Open your bio link, `https://<your domain>/stanleyzheng` (#52), on your phone (signed out), then reload `/admin/stats`: the view is there within a minute.

## 9. Rollback

- **The app**: Vercel's Instant Rollback ([Vercel's docs](https://vercel.com/docs/instant-rollback)): the project's
  Production Deployment tile → Instant Rollback (or Deployments → ⋮ → Instant Rollback) → the deploy → Continue → Confirm
  Rollback. It's live in seconds, without a rebuild. On Hobby it goes back to the immediately previous production deploy
  only. Undoing a rollback (the tile's Manage → promote a deploy) turns **Auto-assign Custom Production Domains back on**:
  after any undo, go back to step 7.1 and turn it off again, or the next merge goes live without your approval.
- **The database is never rolled back.** A bad migration is fixed forward: a new migration (`src/db/schema.ts`, then
  `npx drizzle-kit generate --name <what>`, CLAUDE.md → Commands) in a new pull request (`npm run gates` green, as every change), deployed and promoted as usual.
  Step 7's rule is what keeps the rolled-back version working on the newer schema.

## Notes for #23

- **Migrations over the direct URL.** `DATABASE_URL` from the integration is Neon's pooled URL (PgBouncer, transaction
  mode). The app is fine on it, but migrations are better run over the direct one, which the integration also sets as
  DATABASE_URL_UNPOOLED. `drizzle.config.ts` reads `DATABASE_URL` for now (a `shortcut:` note there says when to switch).
  If a build's migration fails on the pooled URL, that's the fix.
- **Don't keep Neon awake.** On Neon's Free plan the compute scales to zero "after 5 minutes" of inactivity, and on Free
  that's "5 min inactivity; cannot disable". Waking is quick: it "reactivates automatically within a few hundred
  milliseconds" ([scale to zero](https://neon.com/docs/introduction/scale-to-zero)), well inside `/api/health`'s 2 s.
  Free also gives "100 CU-hours/project/month (enough to run a 0.25 CU compute in a project for 400 hours/month)", and once
  they're used the compute is "suspended until the next billing period or until you upgrade"
  ([plans](https://neon.com/docs/introduction/plans)). A month is about 730 hours, so a monitor that keeps the compute awake
  around the clock would use up the allowance and take the site down for the rest of the month. If you add an uptime
  monitor, use it only as a down-alert on `/api/health`, at an interval longer than the 5-minute suspend delay (say every
  15 minutes or more), and check the plan's allowance in Neon's console first.
