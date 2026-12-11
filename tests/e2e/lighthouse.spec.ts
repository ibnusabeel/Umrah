import { test } from "@playwright/test";

/**
 * Lighthouse a11y gate — >= 95 on Home, Counter and Step Guide only (SPEC NFR-3, BRIEF.md:57).
 * T-081 owns the evidence pack; T-051 owns the fixes. QA runs each screen 3 times at 375 px, Thai,
 * light theme, and records the median + every raw score in REVIEWS/qa-<n>.md.
 *
 * Tooling: `lighthouse` CLI against the served `out/` (or `playwright-lighthouse`) is added at
 * T-081. It is deliberately not imported yet so the skeleton has no extra dependency.
 */
test.describe("Lighthouse a11y gate", () => {
  for (const screen of [
    { id: "WC5-LH-HOME", path: "/", name: "Home" },
    { id: "WC5-LH-COUNTER", path: "/counter/", name: "Counter" },
    { id: "WC5-LH-GUIDE", path: "/guide/", name: "Step Guide" },
  ] as const) {
    test.skip(`${screen.id} — Lighthouse accessibility >= 95 (median of 3 runs, 375px Thai)`, async () => {
      // T-081: run Lighthouse 3x against `${baseURL}${screen.path}` with the mobile preset at 375 px,
      // assert the median accessibility score >= 0.95, and attach the JSON artifacts as evidence.
    });
  }
});
