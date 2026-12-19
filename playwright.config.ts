import { defineConfig } from "@playwright/test";

const sizes = { phone: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } };

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (CLAUDE.md, Commands)");
// The run's own database, recreated by the server's command; the tests read it too (e2e/db.spec.ts).
process.env.DATABASE_URL = Object.assign(new URL(process.env.DATABASE_URL), { pathname: "/porch_e2e" }).href; // as withDatabase in src/db/fresh.ts, which Playwright can't load

export default defineConfig({
  testDir: "e2e",
  webServer: [
    {
      command: "node src/db/fresh.ts && npm run start -- -p 3100",
      env: { DATABASE_URL: process.env.DATABASE_URL, PORCH_STATS_PASSWORD: "e2e" },
      url: "http://localhost:3100",
      reuseExistingServer: false,
    },
    // Postgres unreachable: nothing listens on port 1.
    {
      command: "npm run start -- -p 3101",
      env: { DATABASE_URL: "postgres://localhost:1/porch", PORCH_STATS_PASSWORD: "e2e" },
      url: "http://localhost:3101",
      reuseExistingServer: false,
    },
  ],
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  projects: Object.entries(sizes).flatMap(([name, viewport]) =>
    (["light", "dark"] as const).map((colorScheme) => ({ name: `${name}-${colorScheme}`, use: { viewport, colorScheme } })),
  ),
});
