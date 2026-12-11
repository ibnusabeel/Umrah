import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration — QA-owned (T-025, TEST-PLAN.md §Tooling).
 *
 * The suite runs against the *built* static export (`out/`), never `next dev`, because WC-2/WC-3
 * are claims about the service worker and the exported HTML, not about the dev server.
 *
 * Projects (TEST-PLAN §Device matrix):
 *   - android-chrome-375  — base phone, Chromium/Blink, Android Chrome UA
 *   - ios-safari-16.4-375 — WebKit, iOS 16.4 Safari UA (first version with robust SW)
 *   - desktop-chromium-1280 — rail layout / RTL / Lighthouse host
 *
 * A real iPhone (iOS 16.4+) and a real mid-range Android phone remain manual evidence runs for
 * WC-1 and the 24 h WC-3 cold start (TEST-PLAN §WC-1, §WC-3); automation is the regression guard.
 *
 * `npx playwright test --list` must work without starting a server. `webServer` only starts for a
 * real run. Set `PW_BASE_URL` to test an already-running deployment (e.g. a preview URL).
 */
const PORT = Number(process.env.PW_PORT ?? 4173);
const BASE_URL = process.env.PW_BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 60_000,
  expect: { timeout: 7_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  use: {
    baseURL: BASE_URL,
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    serviceWorkers: "allow",
  },
  projects: [
    {
      name: "android-chrome-375",
      use: {
        ...devices["Pixel 5"],
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
        userAgent:
          "Mozilla/5.0 (Linux; Android 13; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
      },
    },
    {
      name: "ios-safari-16.4-375",
      use: {
        ...devices["iPhone 13"],
        viewport: { width: 375, height: 812 },
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1",
      },
    },
    {
      name: "desktop-chromium-1280",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 900 },
      },
    },
  ],
  webServer: process.env.PW_BASE_URL
    ? undefined
    : {
        command: `node tests/e2e/support/static-server.mjs out ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
