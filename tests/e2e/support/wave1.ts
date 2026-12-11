import { expect, type Page, type TestInfo } from "@playwright/test";
import { seedPrefs, seedProgress, waitForHydrated, type Lang } from "./helpers";

/**
 * Wave 1 E2E helpers — Home + Counter only (T-025 / REVIEWS/qa-wave1.md).
 *
 * Every helper assumes the caller has NOT navigated yet: seeds use `addInitScript`, which only
 * applies to subsequent documents. `gotoCounter` is the single place that knows how long the
 * hydration window is allowed to take and what the settled numeral looks like.
 */

export const TH = {
  homeNone: "ยังไม่ได้เริ่ม — มาเริ่มด้วยกันเลย",
  tawaf: (n: number) => `คุณทำฏอวาฟไปแล้ว ${n}/7 รอบ`,
  tawafDone: "ฏอวาฟเสร็จแล้ว",
  saiDone: "สะแอเสร็จแล้ว",
  ribbon: "อุมเราะห์ของคุณเสร็จสมบูรณ์ — อัลฮัมดุลลิลลาห์",
  counter: "ตัวนับรอบ",
  incrementTawaf: /เพิ่มรอบฏอวาฟหนึ่งรอบ/,
  incrementSai: /เพิ่มเที่ยว/,
  minusTawaf: /ลดรอบหนึ่งรอบ/,
  minusSai: /ลดเที่ยว/,
  resetTawaf: "รีเซ็ตตัวนับฏอวาฟ",
  resetSai: "รีเซ็ตตัวนับ",
  confirm: "ยืนยัน",
  cancel: "ยกเลิก",
  minusTitle: "ลดจำนวนลง?",
  completeTawafBody: "ฏอวาฟครบ 7 รอบแล้ว",
  storageChip: "ยังไม่บันทึก",
  atCap: "นับครบ 7 รอบแล้ว — ถ้านับเกิน ให้ใช้ปุ่ม −1",
} as const;

/** `sys.storage.unavailable` verbatim (kept separate so a copy edit is a one-line test diff). */
export const STORAGE_BANNER_TEXT =
  "อุปกรณ์นี้ไม่บันทึกความคืบหน้า (อาจอยู่ในโหมดส่วนตัว) — แอปยังใช้ได้ แต่ตัวเลขจะหายเมื่อปิดหน้า";

export function isDesktop(testInfo: TestInfo): boolean {
  return testInfo.project.name === "desktop-chromium-1280";
}

export function isPhone(testInfo: TestInfo): boolean {
  return !isDesktop(testInfo);
}

/** The visual counter numeral. It is `aria-hidden`; the live sentence is the accessible value. */
export function counterValue(page: Page) {
  return page.locator("p.text-counter");
}

export function incrementButton(page: Page, mode: "tawaf" | "sai" = "tawaf") {
  return page.getByRole("button", {
    name: mode === "tawaf" ? TH.incrementTawaf : TH.incrementSai,
  });
}

export function minusButton(page: Page, mode: "tawaf" | "sai" = "tawaf") {
  // The accessible name changes at 0 ("ไม่สามารถลดต่ำกว่า 0 ได้"), so anchor on the visible −1
  // glyph that the control always renders. `mode` is kept for call-site symmetry with the tabs.
  void mode;
  return page.locator("button").filter({ hasText: "−1" });
}

export function resetButton(page: Page, mode: "tawaf" | "sai" = "tawaf") {
  return page.getByRole("button", { name: mode === "tawaf" ? TH.resetTawaf : TH.resetSai });
}

export function confirmDialog(page: Page) {
  return page.getByRole("alertdialog");
}

/** Wait for the shell + progress store to settle and the numeral to be a real value. */
export async function waitForCounterReady(page: Page): Promise<void> {
  await waitForHydrated(page);
  await expect(counterValue(page)).toHaveText(/^\d+$/, { timeout: 10_000 });
}

export type Seed = { tawaf?: number; sai?: number; stepsDone?: string[]; lang?: Lang };

export async function gotoHome(page: Page, seed: Seed = {}): Promise<void> {
  await seedPrefs(page, seed.lang ?? "th");
  if (seed.tawaf !== undefined || seed.sai !== undefined || seed.stepsDone !== undefined) {
    await seedProgress(page, {
      tawaf: seed.tawaf ?? 0,
      sai: seed.sai ?? 0,
      stepsDone: seed.stepsDone ?? [],
    });
  }
  await page.goto("/");
  await waitForHydrated(page);
}

export async function gotoCounter(page: Page, seed: Seed = {}): Promise<void> {
  await seedPrefs(page, seed.lang ?? "th");
  await seedProgress(page, {
    tawaf: seed.tawaf ?? 0,
    sai: seed.sai ?? 0,
    stepsDone: seed.stepsDone ?? [],
  });
  await page.goto("/counter/");
  await waitForCounterReady(page);
}

/**
 * Rewrite `ub.progress.v1` and reload. Used by policy tests that need several boundary states in
 * one test without paying a whole new context (and without losing the deterministic envelope).
 */
export async function setProgressAndReload(
  page: Page,
  value: { tawaf?: number; sai?: number; stepsDone?: string[] },
): Promise<void> {
  await page.evaluate((state) => {
    window.localStorage.setItem(
      "ub.progress.v1",
      JSON.stringify({
        state: {
          tawaf: state.tawaf ?? 0,
          sai: state.sai ?? 0,
          stepsDone: state.stepsDone ?? [],
          hydratedAt: null,
        },
        version: 1,
      }),
    );
  }, value);
  await page.reload();
  await waitForCounterReady(page);
}

/** Read the persisted envelope exactly as the app wrote it. */
export async function readPersistedProgress(
  page: Page,
): Promise<{ tawaf: number; sai: number; stepsDone: string[] }> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem("ub.progress.v1");
    if (!raw) return { tawaf: 0, sai: 0, stepsDone: [] };
    const parsed = JSON.parse(raw) as {
      state?: { tawaf?: number; sai?: number; stepsDone?: string[] };
    };
    return {
      tawaf: parsed.state?.tawaf ?? 0,
      sai: parsed.state?.sai ?? 0,
      stepsDone: parsed.state?.stepsDone ?? [],
    };
  });
}

/** Make every localStorage access throw, as private mode / a full quota does. */
export async function makeStorageThrow(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const deny = () => {
      throw new DOMException("storage denied by test", "SecurityError");
    };
    Storage.prototype.getItem = deny;
    Storage.prototype.setItem = deny;
    Storage.prototype.removeItem = deny;
  });
}

/** Stub `navigator.vibrate` and record the pulse widths. */
export async function recordVibrations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __vibrations: number[] }).__vibrations = [];
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: (pattern: number | number[]) => {
        (window as unknown as { __vibrations: number[] }).__vibrations.push(
          Array.isArray(pattern) ? pattern[0] ?? 0 : pattern,
        );
        return true;
      },
    });
  });
}

/** Remove `navigator.vibrate` entirely (iOS / unsupported hardware, US-3 E3). */
export async function removeVibration(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined });
  });
}

/** Record every distinct numeral the counter area ever paints, from HTML parse onward. */
export async function recordCounterSequence(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const store: string[] = [];
    (window as unknown as { __counterSeq: string[] }).__counterSeq = store;
    const record = () => {
      const text = document.querySelector("p.text-counter")?.textContent?.trim();
      if (text && store[store.length - 1] !== text) store.push(text);
    };
    const start = () => {
      new MutationObserver(record).observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
      });
      record();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  });
}

export async function counterSequence(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __counterSeq?: string[] }).__counterSeq ?? []);
}

/** No horizontal scroll and no clipped text at the current viewport (375px claim). */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  expect(metrics.scrollWidth, `document scrollWidth ${metrics.scrollWidth} > ${metrics.clientWidth}`).toBeLessThanOrEqual(
    metrics.clientWidth + 1,
  );
  expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
}
