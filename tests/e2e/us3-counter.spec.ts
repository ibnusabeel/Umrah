import { expect, test } from "@playwright/test";
import { waitForHydrated } from "./support/helpers";
import {
  TH,
  confirmDialog,
  counterValue,
  gotoCounter,
  incrementButton,
  makeStorageThrow,
  minusButton,
  readPersistedProgress,
  recordVibrations,
  removeVibration,
  resetButton,
  setProgressAndReload,
  waitForCounterReady,
} from "./support/wave1";

/**
 * US-3 — Counter tawaf + sa'i (S-4 / S-5). Owner wave: T-011 (Wave 1).
 *
 * Policy under test: D-004 `boundariesOnly` + D-008 (`−1` IS offered at 7 and confirms 7→6).
 * SPEC.md was amended by PO Revision 2, so the old "absent at 7" wording is no longer current.
 * AC9 (offline cold start) and the Lighthouse half of AC14 ship with T-041/T-043/T-081 and stay
 * annotated, not green.
 */
test.describe("US-3 Counter", () => {
  test("US3-AC1 — tawaf and sa'i are separate; both labels and values stay visible", async ({ page }) => {
    await gotoCounter(page, { tawaf: 2, sai: 5 });

    const tawafTab = page.getByRole("tab", { name: /ฏอวาฟ/ });
    const saiTab = page.getByRole("tab", { name: /สะแอ/ });
    await expect(tawafTab).toContainText("ฏอวาฟ 2");
    await expect(saiTab).toContainText("สะแอ 5");
    await expect(tawafTab).toHaveAttribute("aria-selected", "true");
    await expect(counterValue(page)).toHaveText("2");

    await saiTab.click();
    await expect(counterValue(page)).toHaveText("5");
    await expect(saiTab).toHaveAttribute("aria-selected", "true");
    await expect(tawafTab).toContainText("ฏอวาฟ 2");

    // SPEC US-3 AC1 wording: "รอบที่ X / 7" — the denominator must be rendered, not only spoken.
    await page.getByRole("tab", { name: /ฏอวาฟ/ }).click();
    const display = await page.locator("main").innerText();
    expect(display, "visible counter text is missing the / 7 total").toMatch(/รอบที่\s*2\s*\/\s*7/);
  });

  test("US3-AC2 — one tap adds exactly 1, shows +1, calls navigator.vibrate(10)", async ({ page }) => {
    await recordVibrations(page);
    await gotoCounter(page);

    await incrementButton(page).click();
    await expect(counterValue(page)).toHaveText("1");
    await expect(page.locator("span.pointer-events-none").filter({ hasText: "+1" })).toBeVisible();

    const vibrations = await page.evaluate(
      () => (window as unknown as { __vibrations: number[] }).__vibrations,
    );
    expect(vibrations).toEqual([10]);
  });

  test("US3-AC3 — reaching 7 shows Alhamdulillah + next action + go-to-step 6", async ({ page }) => {
    await gotoCounter(page, { tawaf: 6 });
    await incrementButton(page).click();
    await expect(counterValue(page)).toHaveText("7");
    await expect(page.getByText("อัลฮัมดุลลิลลาห์")).toBeVisible();
    await expect(page.getByText(TH.completeTawafBody)).toBeVisible();
    await expect(page.getByText("ต่อไป: ละหมาด 2 ร็อกอะฮ์ ›")).toBeVisible();
    await expect(page.getByRole("link", { name: /ไปที่ขั้นตอนที่ 6/ })).toHaveAttribute(
      "href",
      "/guide/?step=6",
    );
  });

  test("US3-AC4 — tapping at 7 stays at 7, shows the Thai at-cap hint, never 8", async ({ page }) => {
    await gotoCounter(page, { tawaf: 6 });
    for (let i = 0; i < 4; i += 1) await incrementButton(page).click();
    await expect(counterValue(page)).toHaveText("7");
    await expect(page.getByText(TH.atCap)).toBeVisible();
    await expect(page.getByText("8", { exact: true })).toHaveCount(0);
  });

  test("US3-AC5 — −1 is visible at 7, confirms 7→6; 2..6 immediate; disabled at 0", async ({ page }) => {
    // 2..6: immediate, no dialog.
    await gotoCounter(page, { tawaf: 6 });
    await expect(minusButton(page)).toBeVisible();
    await minusButton(page).click();
    await expect(counterValue(page)).toHaveText("5");
    await expect(confirmDialog(page)).toHaveCount(0);

    // 7: visible, enabled, opens S-20, confirms 7→6.
    await setProgressAndReload(page, { tawaf: 7 });
    const minusAtSeven = minusButton(page);
    await expect(minusAtSeven).toBeEnabled();
    await expect(minusAtSeven).toHaveAttribute("aria-label", /ตอนนี้ 7 จาก 7/);
    await minusAtSeven.click();
    await expect(confirmDialog(page)).toBeVisible();
    await expect(confirmDialog(page)).toContainText(TH.minusTitle);
    await expect(confirmDialog(page)).toContainText("จะลดจาก 7 เป็น 6");
    await confirmDialog(page).getByRole("button", { name: TH.confirm }).click();
    await expect(counterValue(page)).toHaveText("6");

    // 0: disabled.
    await setProgressAndReload(page, { tawaf: 0 });
    await expect(minusButton(page)).toBeDisabled();
  });

  test("US3-AC6 — reset survives reload and leaves sa'i unchanged", async ({ page }) => {
    await gotoCounter(page, { tawaf: 5, sai: 4 });
    await resetButton(page).click();
    await expect(confirmDialog(page)).toBeVisible();
    await expect(confirmDialog(page)).toContainText("รีเซ็ตตัวนับฏอวาฟ?");
    await confirmDialog(page).getByRole("button", { name: TH.confirm }).click();
    await expect(counterValue(page)).toHaveText("0");

    await page.reload();
    await waitForCounterReady(page);
    await expect(counterValue(page)).toHaveText("0");
    await expect(page.getByRole("tab", { name: /สะแอ/ })).toContainText("สะแอ 4");
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 0, sai: 4 });
  });

  test("US3-AC7 — tawaf=3, sa'i=0 survives reload", async ({ page }) => {
    await gotoCounter(page, { tawaf: 3, sai: 0 });
    await page.reload();
    await waitForCounterReady(page);
    await expect(counterValue(page)).toHaveText("3");
    await expect(page.getByRole("tab", { name: /สะแอ/ })).toContainText("สะแอ 0");
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 3, sai: 0 });
  });

  test("US3-AC8 — tawaf=5 survives tab close; airplane reopen is blocked by SW (T-041/T-043)", async ({
    context,
    page,
  }) => {
    test.info().annotations.push({
      type: "blocked",
      description:
        "Offline/reopen leg is blocked: no service worker is registered in Wave 1 (grep serviceWorker app components lib = route constant only; out/index.html has 0 sw.js references). T-041/T-043 ship registration in Wave 4. The tab-close leg runs here.",
    });
    await gotoCounter(page, { tawaf: 5, sai: 0 });
    await page.close();

    const reopened = await context.newPage();
    await reopened.goto("/counter/");
    await waitForCounterReady(reopened);
    await expect(reopened.locator("p.text-counter")).toHaveText("5");
    await expect(reopened.getByRole("tab", { name: /ฏอวาฟ/ })).toContainText("ฏอวาฟ 5");
  });

  test.fixme(
    "US3-AC9 — offline cold start: tap increments and survives another offline reload (blocked: SW registration T-041/T-043)",
    async () => {},
  );

  test("US3-AC10 — D-004 truth table: 2..6 immediate; 7→6 and 1→0 confirm; cancel leaves the value", async ({
    page,
  }) => {
    await gotoCounter(page);
    for (const value of [2, 4, 6]) {
      await setProgressAndReload(page, { tawaf: value });
      await minusButton(page).click();
      await expect(counterValue(page)).toHaveText(String(value - 1));
      await expect(confirmDialog(page)).toHaveCount(0);
    }

    await setProgressAndReload(page, { tawaf: 7 });
    await minusButton(page).click();
    await expect(confirmDialog(page)).toBeVisible();
    await confirmDialog(page).getByRole("button", { name: TH.cancel }).click();
    await expect(counterValue(page)).toHaveText("7");

    await setProgressAndReload(page, { tawaf: 1 });
    await minusButton(page).click();
    await expect(confirmDialog(page)).toContainText("จะลดจาก 1 เป็น 0");
    await confirmDialog(page).getByRole("button", { name: TH.confirm }).click();
    await expect(counterValue(page)).toHaveText("0");
  });

  test("US3-AC11 — switching counters never increments either value", async ({ page }) => {
    await gotoCounter(page, { tawaf: 4, sai: 2 });
    for (let i = 0; i < 5; i += 1) {
      await page.getByRole("tab", { name: /สะแอ/ }).click();
      await page.getByRole("tab", { name: /ฏอวาฟ/ }).click();
    }
    await expect(counterValue(page)).toHaveText("4");
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 4, sai: 2 });
  });

  test("US3-AC12 — reset confirm resets only the active counter; cancel changes nothing", async ({ page }) => {
    await gotoCounter(page, { tawaf: 5, sai: 4, stepsDone: ["step-1"] });
    await resetButton(page).click();
    await confirmDialog(page).getByRole("button", { name: TH.cancel }).click();
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 5, sai: 4, stepsDone: ["step-1"] });

    await resetButton(page).click();
    await confirmDialog(page).getByRole("button", { name: TH.confirm }).click();
    await expect(counterValue(page)).toHaveText("0");
    await expect(page.getByRole("tab", { name: /สะแอ/ })).toContainText("สะแอ 4");
    expect(await readPersistedProgress(page)).toMatchObject({ tawaf: 0, sai: 4, stepsDone: ["step-1"] });
  });

  test("US3-AC13 — switch away and back: value unchanged", async ({ page }) => {
    await gotoCounter(page, { tawaf: 3, sai: 3 });
    await page.getByRole("tab", { name: /สะแอ/ }).click();
    await expect(counterValue(page)).toHaveText("3");
    await page.getByRole("tab", { name: /ฏอวาฟ/ }).click();
    await expect(counterValue(page)).toHaveText("3");
  });

  test("US3-AC14 — value change is announced in a polite live region (Lighthouse half blocked at T-081)", async ({
    page,
  }) => {
    test.info().annotations.push({
      type: "blocked",
      description: "Lighthouse ≥95 half is T-081 (Wave 5); the live-region half runs here.",
    });
    await gotoCounter(page);
    await incrementButton(page).click();
    await expect(page.getByRole("status").filter({ hasText: "รอบที่ 1 จาก 7" })).toBeVisible();
    await expect(page.locator('[aria-live="assertive"]')).toHaveCount(0);
  });

  test("US3-E1 — two rapid taps increment exactly 2", async ({ page }) => {
    await gotoCounter(page);
    await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>('button[aria-label^="เพิ่มรอบฏอวาฟ"]');
      button?.click();
      button?.click();
    });
    await expect(counterValue(page)).toHaveText("2");
  });

  test("US3-E2 — visibility change does not change a count without a tap", async ({ page }) => {
    await gotoCounter(page, { tawaf: 3 });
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
    await expect(counterValue(page)).toHaveText("3");
  });

  test("US3-E3 — navigator.vibrate absent: increments, no error shown", async ({ page }) => {
    await removeVibration(page);
    await gotoCounter(page);
    await incrementButton(page).click();
    await expect(counterValue(page)).toHaveText("1");
    await expect(page.getByText("ตัวนับมีปัญหา")).toHaveCount(0);
  });

  test("US3-E4 — storage unavailable: counter works in memory with the not-saved chip", async ({ page }) => {
    await makeStorageThrow(page);
    await page.goto("/counter/");
    await waitForCounterReady(page);
    await incrementButton(page).click();
    await expect(counterValue(page)).toHaveText("1");
    await expect(page.getByText(TH.storageChip)).toBeVisible();
  });
});
