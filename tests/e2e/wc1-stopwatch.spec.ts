import { expect, test } from "@playwright/test";
import { waitForHydrated } from "./support/helpers";
import { TH, counterValue, incrementButton, isDesktop, waitForCounterReady } from "./support/wave1";

/**
 * WC-1 — a first-time pilgrim reaches a tawaf count of `1` in <= 30 s on a 375 px Thai screen.
 *
 * K-005: the Win Condition proof is a HUMAN stopwatch run with a neutral observer. The automated
 * `WC1-E2E` is a regression guard on the same path and the timing budget; it is not a substitute
 * for the manual protocol. The manual protocol is recorded in `REVIEWS/qa-wave1.md` and remains
 * unexecuted until a real device + observer run.
 */
test.describe("WC-1 30-second first count", () => {
  test("WC1-E2E — Home → Counter → +1 renders 1 within 30 s at 375px Thai (3 runs)", async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo), "WC-1 is a 375px phone claim");
    const measurements: number[] = [];

    for (let run = 1; run <= 3; run += 1) {
      await page.goto("/");
      const started = Date.now();
      await waitForHydrated(page);
      await page.getByRole("link", { name: /ตัวนับรอบ/ }).click();
      await page.waitForURL("**/counter/");
      await waitForCounterReady(page);
      await incrementButton(page).click();
      await expect(counterValue(page)).toHaveText("1");
      const elapsed = Date.now() - started;
      measurements.push(elapsed);

      testInfo.annotations.push({
        type: `wc1-run-${run}`,
        description: `${elapsed} ms (Home first paint → numeral 1, 375px, Thai)`,
      });
      expect(elapsed, `run ${run} exceeded the 30 s budget`).toBeLessThanOrEqual(30_000);

      await page.evaluate(() => window.localStorage.removeItem("ub.progress.v1"));
    }

    expect(measurements).toHaveLength(3);
    expect(Math.max(...measurements)).toBeLessThanOrEqual(30_000);
  });

  test("WC1-NO-INTERMEDIATE — the Counter card route is /counter/ with no interstitial", async ({ page }) => {
    await page.goto("/");
    await waitForHydrated(page);
    await page.getByRole("link", { name: /ตัวนับรอบ/ }).click();
    await page.waitForURL("**/counter/");
    expect(new URL(page.url()).pathname).toBe("/counter/");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: TH.incrementTawaf })).toBeVisible();
  });

  test.fixme(
    "WC1-MANUAL — neutral-observer stopwatch: 5 runs, fresh storage, real Android/iPhone at 375px Thai; " +
      "timer starts at first painted pixel of Home (S-24 included) and stops when numeral 1 is fully rendered; " +
      "pass = every run <= 30.0 s. Protocol in REVIEWS/qa-wave1.md; NOT EXECUTED in this environment.",
    async () => {},
  );
});
