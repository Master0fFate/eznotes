import { defineConfig, devices } from "@playwright/test";

const url = process.env.EZNOTES_BASE_URL;
const baseURL = url ?? "http://127.0.0.1:3112";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 3,
  timeout: 35000,
  expect: { timeout: 8000 },
  reporter: "line",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: url ? undefined : {
    command: "pnpm start -p 3112",
    url: baseURL,
    timeout: 90000,
  },
});
