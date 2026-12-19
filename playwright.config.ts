import { defineConfig } from "@playwright/test";

const sizes = { phone: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: "e2e",
  webServer: {
    command: "rm -f data/e2e.db && npm run start -- -p 3100",
    env: { PORCH_DB: "data/e2e.db", PORCH_STATS_PASSWORD: "e2e" },
    url: "http://localhost:3100",
    reuseExistingServer: false,
  },
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  projects: Object.entries(sizes).flatMap(([name, viewport]) =>
    (["light", "dark"] as const).map((colorScheme) => ({ name: `${name}-${colorScheme}`, use: { viewport, colorScheme } })),
  ),
});
