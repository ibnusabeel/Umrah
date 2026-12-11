import { expect, test } from "@playwright/test";
import { seedProgress, waitForHydrated } from "./support/helpers";
import {
  TH,
  confirmDialog,
  counterSequence,
  counterValue,
  gotoCounter,
  incrementButton,
  minusButton,
  readPersistedProgress,
  recordCounterSequence,
  resetButton,
  waitForCounterReady,
} from "./support/wave1";

/**
 * WC-2 — never lose a number.
 *
 * Automated here: round-trip across reload and tab close, over-tap recovery, non-decreasing
 * events, hydration never painting 0, rapid taps. Blocked by Wave 4 and recorded as such:
 * browser-process + airplane reopen and a real SW update (no service worker is registered yet;
 * T-041/T-043). The 10-minute lock stays a manual device protocol.
 */
test.describe("WC-2 persistence / non-decreasing counts", () => {
  test("WC2-ROUNDTRIP — counts + checklist survive reload and tab close", async ({ context, page }) => {
    test.info().annotations.push({
      type: "blocked",
      description:
        "Offline/cold-process leg blocked: no service worker registration in Wave 1 (T-041/T-043). Reload + tab close run here.",
    });
    await seedProgress(page, { tawaf: 3, sai: 2, stepsDone: ["step-1", "step-3"] });
    await page.goto("/counter/");
    await waitForCounterReady(page);
    await expect(counterValue(page)).toHaveText("3");

    await page.reload();
    await waitForCounterReady(page);
    await expect(counterValue(page)).toHaveText("3");
    await expect(page.getByRole("tab", { name: /สะแอ/ })).toContainText("สะแอ 2");

    const persisted = await readPersistedProgress(page);
    expect(persisted).toMatchObject({ tawaf: 3, sai: 2, stepsDone: ["step-1", "step-3"] });

    await page.close();
    const reopened = await context.newPage();
    await reopened.goto("/counter/");
    await waitForCounterReady(reopened);
    await expect(reopened.locator("p.text-counter")).toHaveText("3");
    expect(await readPersistedProgress(reopened)).toMatchObject({
      tawaf: 3,
      sai: 2,
      stepsDone: ["step-1", "step-3"],
    });
  });

  test("WC2-OVERTAP — 7 → −1 (confirm) → 6 → reload → 6 (D-008)", async ({ page }) => {
    await gotoCounter(page, { tawaf: 7, sai: 0 });
    await expect(minusButton(page)).toBeEnabled();
    await minusButton(page).click();
    await expect(confirmDialog(page)).toBeVisible();
    await confirmDialog(page).getByRole("button", { name: TH.confirm }).click();
    await expect(counterValue(page)).toHaveText("6");

    await page.reload();
    await waitForCounterReady(page);
    await expect(counterValue(page)).toHaveText("6");
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 6 });
  });

  test("WC2-NO-DECREASE — reload, visibility, navigation, cancel and tab close never decrease", async ({
    context,
    page,
  }) => {
    await gotoCounter(page, { tawaf: 5, sai: 4 });
    const assertFive = async (label: string) => {
      await expect(counterValue(page), `after ${label}`).toHaveText("5");
      const persisted = await readPersistedProgress(page);
      expect(persisted.tawaf, `persisted value after ${label}`).toBeGreaterThanOrEqual(5);
    };

    await page.reload();
    await waitForCounterReady(page);
    await assertFive("reload");

    await page.evaluate(() => {
      try {
        Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
        document.dispatchEvent(new Event("visibilitychange"));
        Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
      } catch {
        // WebKit may refuse the override; the dispatch alone still exercises listeners.
      }
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await assertFive("visibility change");

    await page.getByRole("navigation").getByRole("link", { name: "หน้าหลัก" }).click();
    await page.waitForURL("**/");
    await page.getByRole("navigation").getByRole("link", { name: "ตัวนับ" }).click();
    await page.waitForURL("**/counter/");
    await waitForCounterReady(page);
    await assertFive("navigation Home → Counter");

    await resetButton(page).click();
    await expect(confirmDialog(page)).toBeVisible();
    await confirmDialog(page).getByRole("button", { name: TH.cancel }).click();
    await assertFive("cancelled reset");

    await page.goBack();
    await page.waitForURL("**/");
    await page.goForward();
    await page.waitForURL("**/counter/");
    await waitForCounterReady(page);
    await assertFive("history back/forward");

    await page.close();
    const reopened = await context.newPage();
    await reopened.goto("/counter/");
    await waitForCounterReady(reopened);
    await expect(reopened.locator("p.text-counter")).toHaveText("5");
    expect((await readPersistedProgress(reopened)).tawaf).toBe(5);
  });

  test("WC2-HYDRATION — cold start never paints 0 before the stored value", async ({ page }) => {
    test.info().annotations.push({
      type: "note",
      description:
        "The tap-queue half is proven by tests/counter.test.tsx (no deterministic E2E seam: prefs+progress rehydrate in one effect). This test proves the rendered numeral never shows 0 before 4.",
    });
    await recordCounterSequence(page);
    await seedProgress(page, { tawaf: 4, sai: 0, stepsDone: [] });
    await page.goto("/counter/");
    await waitForCounterReady(page);
    await expect(counterValue(page)).toHaveText("4");
    await page.waitForTimeout(250);

    const sequence = await counterSequence(page);
    expect(sequence, "counter numeral never rendered").not.toHaveLength(0);
    const storedIndex = sequence.indexOf("4");
    expect(storedIndex, `sequence was ${JSON.stringify(sequence)}`).toBeGreaterThanOrEqual(0);
    const beforeStored = sequence.slice(0, storedIndex);
    expect(beforeStored, `0 painted before the stored value: ${JSON.stringify(sequence)}`).not.toContain("0");
    expect(sequence.slice(storedIndex + 1)).not.toContain("0");
  });

  test("WC2-RAPID — two rapid taps add exactly 2", async ({ page }) => {
    await gotoCounter(page);
    await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>('button[aria-label^="เพิ่มรอบฏอวาฟ"]');
      button?.click();
      button?.click();
    });
    await expect(counterValue(page)).toHaveText("2");
    expect((await readPersistedProgress(page)).tawaf).toBe(2);
  });

  test.fixme(
    "WC2-SW-UPDATE — count/checklist survive a real SW update (blocked: SW registration is T-041/T-043, Wave 4)",
    async () => {},
  );

  test.fixme(
    "WC2-OFFLINE-COLD-START — close the browser process, block all network, reopen /counter/ and keep the count " +
      "(blocked: no service worker is registered in Wave 1; out/index.html contains no sw.js reference and " +
      "out/sw.js precaches only /offline/, not / or /counter/).",
    async () => {},
  );
});
