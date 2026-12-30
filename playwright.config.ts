import { defineConfig } from "@playwright/test";
import { ownerGitHubId } from "./e2e/owner.ts";

const sizes = { phone: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } };

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (CLAUDE.md, Commands)");
// as withDatabase in src/db/fresh.ts, which Playwright can't load
const named = (name: string) => Object.assign(new URL(process.env.DATABASE_URL!), { pathname: `/${name}` }).href;
// The run's own database, recreated by the server's command; the tests read it too (e2e/db.spec.ts).
process.env.DATABASE_URL = named("porch_e2e");
process.env.PORCH_E2E_EDIT_URL = named("porch_e2e_edit"); // e2e/edit.spec.ts writes there

// Auth.js on every test server: no real OAuth app (GitHub is never reached), AUTH_TRUST_HOST for `next start` off Vercel.
const auth = { AUTH_SECRET: "e2e-only-secret-e2e-only-secret-0", AUTH_TRUST_HOST: "1", AUTH_GITHUB_ID: "e2e-client", AUTH_GITHUB_SECRET: "e2e", OWNER_GITHUB_ID: ownerGitHubId };
// The stand-ins for every outside service (e2e/fakes.ts, docs/app/local-proof.md); each app server points its services there.
const fakesPort = 3190;
const fakes = { PORCH_FAKES: `http://127.0.0.1:${fakesPort}` };

// Each of the page's other states on a server and database of its own (`node src/db/fresh.ts <state>`).
const states = { empty: 3102, long: 3103, bare: 3104, edit: 3105 };

export default defineConfig({
  testDir: "e2e",
  webServer: [
    { command: `node e2e/fakes.ts ${fakesPort}`, url: `http://127.0.0.1:${fakesPort}/_sent`, reuseExistingServer: false },
    {
      timeout: 120_000, // six servers start at once; CI is slower than the Mac
      command: "node src/db/fresh.ts && npm run start -- -p 3100",
      env: { DATABASE_URL: process.env.DATABASE_URL, PORCH_URL: "http://localhost:3100", ...auth, ...fakes }, // the QR code (#13) points back at this server
      url: "http://localhost:3100",
      reuseExistingServer: false,
    },
    // Postgres unreachable: nothing listens on port 1. Ready when a static file answers, so a page that needs the database fails its own test (#28).
    {
      timeout: 120_000, // six servers start at once; CI is slower than the Mac
      command: "npm run start -- -p 3101",
      env: { DATABASE_URL: "postgres://localhost:1/porch", ...auth, ...fakes },
      url: "http://localhost:3101/me.jpg",
      reuseExistingServer: false,
    },
    ...Object.entries(states).map(([state, port]) => ({
      timeout: 120_000, // six servers start at once; CI is slower than the Mac
      command: `node src/db/fresh.ts ${state} && npm run start -- -p ${port}`,
      env: { DATABASE_URL: named(`porch_e2e_${state}`), ...auth, ...fakes },
      url: `http://localhost:${port}/me.jpg`,
      reuseExistingServer: false,
    })),
  ],
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  projects: [
    // Runs before any test visits the page: proves the run starts on an empty hits table (#28).
    { name: "fresh", testMatch: "fresh.setup.ts" },
    ...Object.entries(sizes).flatMap(([name, viewport]) =>
      (["light", "dark"] as const).map((colorScheme) => ({ name: `${name}-${colorScheme}`, use: { viewport, colorScheme }, testIgnore: "edit.spec.ts", dependencies: ["fresh"] })),
    ),
    // The tests that change rows, in workers of their own (so their database client is the edit server's) on a database no other test reads.
    { name: "edit", testMatch: "edit.spec.ts", use: { viewport: sizes.desktop, baseURL: `http://localhost:${states.edit}` } },
  ],
});
