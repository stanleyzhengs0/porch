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

Production's database is the Neon project `gentle-math-75007294` (already made). Either:

- **Vercel's Neon integration** (preferred): the project → Storage → Connect Database → Neon → pick the existing project
  `gentle-math-75007294`. Turn on a database branch per preview. It sets `DATABASE_URL` in each environment: Production on
  Neon's `production` branch, each preview on a Neon branch of its own (a copy of production's, so a preview never writes
  to production's rows). It sets some other names too; the app reads only `DATABASE_URL`.
- **By hand**: the project → Settings → Environment Variables → `DATABASE_URL`, one value per environment, from
  `neon connection-string` for the branch you want. Previews then share one database instead of a branch each.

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
| `DATABASE_URL` | `postgres://localhost:5432/porch_dev` (CLAUDE.md → Commands) | Neon's integration, the preview's own branch (step 2) | Neon's integration, the `production` branch (step 2) |
| `AUTH_SECRET` | `npx auth secret`, your own | a fresh `npx auth secret` | another fresh `npx auth secret` |
| `AUTH_GITHUB_ID` | the development app's Client ID (step 3) | the production app's Client ID | the production app's Client ID |
| `AUTH_GITHUB_SECRET` | the development app's client secret | the production app's client secret | the production app's client secret |
| `OWNER_GITHUB_ID` | `98123906` (step 5) | `98123906` | `98123906` |
| `PORCH_URL` | unset (falls back to `http://localhost:3000`) | unset | `https://<your domain>` (the domain is set in #24; until then the production `*.vercel.app` address) |

Mark `AUTH_SECRET` and `AUTH_GITHUB_SECRET` Sensitive in Vercel. Nothing else needs setting:

- `AUTH_TRUST_HOST`: Vercel sets what Auth.js needs itself (Auth.js trusts the host when it runs on Vercel), and `next dev`
  doesn't need it. Only `next start` off Vercel (your own server, or the tests) needs `AUTH_TRUST_HOST=1`.
- `VERCEL_GIT_COMMIT_SHA`: Vercel sets it on every deploy (Settings → Environment Variables → "Automatically expose System
  Environment Variables", on by default); `/api/health` shows it as `commit`, and `dev` where it's unset.

The server checks these at start (`src/lib/env.ts`, from `src/instrumentation.ts`): a missing or malformed one stops it with
`Missing or invalid env: <names>` in Vercel's runtime logs (the names only, never a value). The build doesn't check them, so
the build passing says nothing about the env: step 8's `/api/health` does.

## 5. The owner's GitHub id

`OWNER_GITHUB_ID` is the only account let into the admin pages: `98123906`, from `gh api users/stanleyzhengs0 -q .id`. Unset or
wrong, nobody gets in (and the server won't start: it must be digits).

## 6. The first deploy and the first seed

1. Deploy: push to master, or the project → Deployments → Redeploy. The build migrates production's database.
2. Seed it once, from a checkout on your Mac, with production's URL for that one command only (never in a file):
   `DATABASE_URL="$(neon connection-string production)" npm run db:seed`. It writes the first profile and its links from
   `src/config/porch.ts`; run again, it does nothing, so it never overwrites what you've changed since.
3. Before the seed, `/` shows the not-seeded state; after it, the page. Previews branched before the seed are empty too:
   redeploy them, or open a new one.

## 7. How master's deploys wait for your approval

A merge to master builds a production deploy, but it goes live only when you promote it:

1. Once: the project → Settings → Environments → Production → turn off **Auto-assign Custom Production Domains**. Production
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
3. Open `/` on your phone (signed out), then reload `/admin/stats`: the view is there within a minute.

## 9. Rollback

- **The app**: Vercel's Instant Rollback: the project → Deployments → the last good production deploy → ⋯ → Instant
  Rollback. It's live in seconds, without a rebuild. On Hobby it goes back to the previous production deploy only. After a
  rollback Vercel stops auto-assigning production; the next release is promoted as in step 7.
- **The database is never rolled back.** A bad migration is fixed forward: a new migration (`src/db/schema.ts`, then
  `npx drizzle-kit generate --name <what>`, CLAUDE.md → Commands) in a new pull request (`npm run gates` green, as every change), deployed and promoted as usual.
  Step 7's rule is what keeps the rolled-back version working on the newer schema.
