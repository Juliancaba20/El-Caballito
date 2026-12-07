import { defineConfig } from "@playwright/test";

const puerto = process.env.PORT ?? "3210";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${puerto}`, launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined } },
  webServer: { command: `npm run start -- -p ${puerto}`, url: `http://localhost:${puerto}`, reuseExistingServer: true, timeout: 120_000 },
});
