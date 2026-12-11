import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, seedProgress, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll, isDesktop } from "./support/wave1";

/**
 * US-2 — Interactive step guide (S-3 / S-3c). QA-owned AC regression (T-025, Wave 2).
 *
 * This file is the independent AC matrix for US-2. Dev's `wave2-guide-dua.spec.ts` is evidence,
 * not a substitute: every row below asserts the SPEC text itself.
 *
 * D-010 (audio-absent v1): there is no play/pause control. Every recite item renders the C-30
 * permanent gap (`guide.audio.gap`); the screen renders the C-31 limitation notice
 * (`guide.audio.limitation`). Both are static text, never the transient `guide.audio.unavailable`
 * copy. US-2 AC7 is DEFERRED to v1.1 (not passed) and is represented by a skipped row.
 */

type StepRecord = {
  id: string;
  stepNo: number;
  titleTH: string;
  summaryTH: string;
  badge: "mandatory" | "sunnah" | "caution";
  reciteRefs: string[];
};
type DuaRecord = {
  id: string;
  titleTH: string;
  arabic: string;
  translationTH: string;
  audioRef: string | null;
};

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const STEPS = readData<{ items: StepRecord[] }>("steps.json").items.sort((a, b) => a.stepNo - b.stepNo);
const DUAS = readData<{ items: DuaRecord[] }>("duas.json").items;
const DUA_BY_ID = new Map(DUAS.map((dua) => [dua.id, dua]));

const TH = {
  next: "ถัดไป",
  previous: "ก่อนหน้า",
  limitation:
    "เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้ — ข้อความอาหรับและคำแปลไทยครบถ้วน",
  progress: (n: number) => `ทำแล้ว ${n}/8`,
  completeTitle: "อุมเราะห์ของคุณเสร็จสมบูรณ์ — อัลฮัมดุลลิลลาห์",
} as const;

const TRANSIENT_TH = ["เสียงยังใช้ไม่ได้", "เสียงยังไม่พร้อม"];

async function gotoGuide(
  page: Page,
  step: number | "next",
  options: { stepsDone?: string[]; lang?: Lang } = {},
): Promise<void> {
  await seedPrefs(page, options.lang ?? "th");
  await seedProgress(page, { stepsDone: options.stepsDone ?? [] });
  await page.goto(`/guide/?step=${step}`);
  await waitForHydrated(page);
}

async function expectStep(page: Page, stepNo: number): Promise<void> {
  const card = page.getByTestId("step-card");
  await expect(card).toHaveAttribute("data-step", String(stepNo));
  await expect(card.getByRole("heading", { level: 2 })).toHaveText(STEPS[stepNo - 1].titleTH);
}

/** Assert the shared D-010 no-audio contract on a guide screen. */
async function expectNoPlayControl(page: Page): Promise<void> {
  await expect(page.getByTestId("audio-button")).toHaveCount(0);
  await expect(page.getByTestId("dua-quick-play")).toHaveCount(0);
  await expect(page.getByTestId("audio-unavailable")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /ฟังเสียง|หยุดเสียง|Play audio|Pause audio|تشغيل الصوت|إيقاف مؤقت/ }),
  ).toHaveCount(0);
}

async function expectStaticNotice(page: Page): Promise<void> {
  const notice = page.getByTestId("audio-limitation");
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(TH.limitation);
  expect(await notice.getAttribute("role")).toBeNull();
  expect(await notice.getAttribute("aria-live")).toBeNull();
  expect(await notice.getAttribute("tabindex")).toBeNull();
  expect(await notice.locator("button").count()).toBe(0);
  await expect(notice).not.toHaveClass(/danger|destructive|error/);
}

test.describe("US-2 Step guide", () => {
  test("US2-AC1 — 8 steps in canonical order and a progress bar N/8", async ({ page }) => {
    await gotoGuide(page, 1, { stepsDone: ["step-1", "step-2", "step-3"] });

    const bar = page.getByRole("progressbar");
    await expect(bar).toHaveAttribute("aria-valuemax", "8");
    await expect(bar).toHaveAttribute("aria-valuenow", "3");
    await expect(bar).toHaveAttribute("aria-valuetext", TH.progress(3));
    await expect(page.getByText(TH.progress(3))).toBeVisible();

    await expect(page.getByRole("button", { name: TH.previous })).toBeDisabled();
    for (let stepNo = 1; stepNo <= 8; stepNo += 1) {
      await expectStep(page, stepNo);
      if (stepNo < 8) await page.getByRole("button", { name: TH.next }).click();
    }
    await expect(page.getByRole("button", { name: TH.next })).toBeDisabled();
  });

  test("US2-AC2 — every step renders title, explanation, recite text, the permanent gap, done toggle and one badge", async ({
    page,
  }) => {
    await gotoGuide(page, 1);

    for (const step of STEPS) {
      await expectStep(page, step.stepNo);
      const card = page.getByTestId("step-card");

      // Title + short explanation. v2 wraps religious terms in C-25 triggers, so the summary is
      // split across nodes and never appears as one contiguous string: assert its head and tail
      // fragments, which is enough to prove the right summary rendered for this step.
      await expect(card.getByRole("heading", { level: 2 })).toHaveText(step.titleTH);
      const summary = card.getByTestId("step-summary");
      // C-25 wraps terms in trigger buttons (whose sr-only definition text also lands in the
      // accessible text), so compare the summary with every trigger subtree removed.
      const plain = await summary.evaluate((element) => {
        const clone = element.cloneNode(true) as HTMLElement;
        // Drop the sr-only definition/live-region nodes, then replace each term trigger with its
        // visible label so the sentence reads as plain prose again.
        for (const node of Array.from(clone.querySelectorAll(".sr-only"))) node.remove();
        for (const trigger of Array.from(clone.querySelectorAll("[data-testid='term-trigger']"))) {
          const label = (trigger.getAttribute("data-term") && trigger.textContent) || trigger.textContent || "";
          trigger.replaceWith(document.createTextNode(label));
        }
        return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
      });
      expect(plain).toBe(step.summaryTH.replace(/\s+/g, " ").trim());

      // Exactly one badge, and it names one of the three allowed labels.
      await expect(card.getByTestId("step-badge")).toHaveCount(1);
      await expect(card.getByTestId("step-badge")).toHaveAttribute("data-badge", step.badge);

      // Every recite record: Arabic + Thai meaning are present and non-blank (v2 dropped the
      // transliteration, so the meaning is the only non-Arabic text on the item).
      const recite = card.getByTestId("recite-item");
      expect(await recite.count()).toBe(step.reciteRefs.length);
      for (let index = 0; index < step.reciteRefs.length; index += 1) {
        const dua = DUA_BY_ID.get(step.reciteRefs[index]);
        expect(dua, `missing du'a ${step.reciteRefs[index]}`).toBeDefined();
        const item = recite.nth(index);
        await expect(item).toHaveAttribute("data-dua", dua!.id);
        expect((await item.getByTestId("arabic-text").textContent())?.trim()).toBe(dua!.arabic.trim());
        expect(await item.getByTestId("meaning-block").innerText()).toContain(dua!.translationTH);
      }

      // D-012: no per-recite-item audio sentence remains on the card.
      await expect(card.getByTestId("audio-gap")).toHaveCount(0);
      await expectNoPlayControl(page);

      // The done toggle is a real pressed-state control.
      await expect(card.getByTestId("step-done")).toHaveAttribute("aria-pressed", "false");

      if (step.stepNo < 8) await page.getByRole("button", { name: TH.next }).click();
    }
  });

  test("US2-AC3 — step 5 (tawaf) shows >=1 recite item and the บังคับ badge", async ({ page }) => {
    await gotoGuide(page, 5);
    const card = page.getByTestId("step-card");
    // HYDRATION RACE (not a data bug): `/guide/` ships a prerendered skeleton and the step list
    // arrives with hydration. Locator auto-waiting does not cover the count() form below, which
    // reads 0 if it runs between paint and hydration — that is the only way it flakes (measured:
    // 3 recite items on all three viewports once hydrated). Wait for the first recite item first.
    await expect(card.getByTestId("recite-item").first()).toBeVisible();
    expect(await card.getByTestId("recite-item").count()).toBeGreaterThanOrEqual(1);
    await expect(card.getByTestId("step-badge")).toContainText("บังคับ");
    await expect(card.getByTestId("step-badge")).toHaveAttribute("data-badge", "mandatory");
    await expect(card.locator('[data-dua="dua-black-stone"]')).toHaveCount(1);
  });

  test("US2-AC4 — step 8 shows the after-umrah du'a and its badge", async ({ page }) => {
    await gotoGuide(page, 8);
    const card = page.getByTestId("step-card");
    const afterUmrah = DUA_BY_ID.get("dua-after-umrah")!;
    await expect(card.locator('[data-dua="dua-after-umrah"]')).toHaveCount(1);
    await expect(card).toContainText(afterUmrah.titleTH);
    await expect(card.getByTestId("step-badge")).toHaveAttribute("data-badge", STEPS[7].badge);
  });

  test("US2-AC5 — marking step 3 done survives reload and the progress bar is unchanged (WC-2)", async ({ page }) => {
    await gotoGuide(page, 3);
    const done = page.getByTestId("step-done");
    await done.click();
    await expect(done).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    await expect(page.getByText(TH.progress(1))).toBeVisible();

    await page.reload();
    await waitForHydrated(page);
    await expect(page.getByTestId("step-done")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    await expect(page.getByText(TH.progress(1))).toBeVisible();
  });

  test("US2-AC6 — swipe, Prev/Next buttons and pager-scoped arrow keys all navigate", async ({ page }) => {
    await gotoGuide(page, 3);

    await page.getByRole("button", { name: TH.next }).click();
    await expectStep(page, 4);
    await page.getByRole("button", { name: TH.previous }).click();
    await expectStep(page, 3);

    // Arrow keys only act inside the pager container. Each direction starts from a settled
    // document so a router transition cannot be mistaken for a second key press.
    await page.getByRole("button", { name: TH.next }).focus();
    await page.keyboard.press("ArrowRight");
    await expectStep(page, 4);

    await page.goto("/guide/?step=4");
    await waitForHydrated(page);
    await page.getByRole("button", { name: TH.next }).focus();
    await page.keyboard.press("ArrowLeft");
    await expectStep(page, 3);

    // A right-to-left touch swipe moves back one step (the direction Dev's Wave 2 proof uses).
    await page.goto("/guide/?step=4");
    await waitForHydrated(page);
    await page.getByTestId("step-swipe").evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const y = rect.top + rect.height / 2;
      const init = (x: number) => ({
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: "touch",
        clientX: x,
        clientY: y,
      });
      element.dispatchEvent(new PointerEvent("pointerdown", init(rect.right - 20)));
      element.dispatchEvent(new PointerEvent("pointerup", init(rect.left + 20)));
    });
    await expectStep(page, 3);
  });

  test.skip("US2-AC7 — DEFERRED to v1.1 (D-010): navigating while audio plays stops the previous recitation", () => {
    // No audio ships in v1, so there is nothing to start or stop. The v1.1 audio path must
    // restore this proof (T-041/T-060). This row is deferred, never reported as pass.
  });

  test("US2-AC8 — a step with no bundled recording renders no audio copy, keeps the meaning and never the transient copy", async ({
    page,
  }) => {
    await gotoGuide(page, 4);
    const card = page.getByTestId("step-card");

    // v1: every record has audioRef === null.
    for (const step of STEPS) {
      for (const id of step.reciteRefs) expect(DUA_BY_ID.get(id)?.audioRef).toBeNull();
    }

    // D-012: the per-record sentence is gone; the screen notice is the single statement.
    await expect(card.getByTestId("audio-gap")).toHaveCount(0);
    await expect(card.getByText(/สำหรับดุอาบทนี้/)).toHaveCount(0);
    // v2: the transliteration was removed from the product, so it must never reappear here.
    await expect(card.getByText("ถอดเสียง")).toHaveCount(0);
    await expect(card.getByTestId("meaning-block").first()).toBeVisible();
    expect((await card.innerText()).length).toBeGreaterThan(80);
    await expectNoPlayControl(page);
    for (const transient of TRANSIENT_TH) await expect(page.getByText(transient)).toHaveCount(0);
  });

  test("US2-AC9 — all 8 done shows the completion state naming the next action", async ({ page }) => {
    await gotoGuide(page, "next", { stepsDone: STEPS.map((step) => step.id) });
    const complete = page.getByTestId("guide-complete");
    await expect(complete).toBeVisible();
    await expect(complete.getByRole("heading", { level: 2 })).toHaveText(TH.completeTitle);
    await expect(complete.getByRole("link", { name: "กลับหน้าหลัก" })).toHaveAttribute("href", "/");
    await expect(complete.getByRole("button", { name: "ทบทวนขั้นตอน" })).toBeVisible();
  });

  test("US2-AC10 — keyboard-only reaches and operates done, read-full, prev and next", async ({ page }, testInfo) => {
    await gotoGuide(page, 3);

    // Done toggle: focus + Enter.
    const done = page.getByTestId("step-done");
    await done.focus();
    await page.keyboard.press("Enter");
    await expect(done).toHaveAttribute("aria-pressed", "true");

    // "Read full" link: focus + Enter navigates to the du'a detail.
    const readFull = page.getByRole("link", { name: "อ่านเต็ม" }).first();
    await readFull.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/dua\/.+\/\?from=step:3/);
    await page.goto("/guide/?step=3");
    await waitForHydrated(page);
    await expectStep(page, 3);

    // Pager: focus + Enter advances.
    await page.getByRole("button", { name: TH.next }).focus();
    await page.keyboard.press("Enter");
    await expectStep(page, 4);

    // Full Tab walk is Chromium-only: WebKit's default Tab policy skips links (Safari setting).
    if (!isDesktop(testInfo) && testInfo.project.name !== "ios-safari-16.4-375") {
      await page.goto("/guide/?step=3");
      await waitForHydrated(page);
      const seen = new Set<string>();
      for (let i = 0; i < 30; i += 1) {
        await page.keyboard.press("Tab");
        const id = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el) return "";
          return el.getAttribute("data-testid") ?? el.textContent?.trim() ?? "";
        });
        seen.add(id);
      }
      expect([...seen].some((value) => value === "step-done")).toBe(true);
      expect([...seen].some((value) => value === "อ่านเต็ม")).toBe(true);
      expect([...seen].some((value) => value === TH.next)).toBe(true);
      expect([...seen].some((value) => value === TH.previous)).toBe(true);
    }
  });

  test.skip("US2-E1 — BLOCKED (T-041/T-043): guide opens offline with all 8 steps and the permanent gap", () => {
    // Requires the service worker + prepare walk; no SW is registered in this wave.
  });

  for (const lang of ["en", "ar"] as const) {
    test(`US2-E2 (${lang.toUpperCase()}) — chrome translated, the du'a Arabic unchanged and the Thai meaning present`, async ({
      page,
    }) => {
      const copy = {
        en: {
          limitation: "This version does not include recorded recitation",
          gap: "This version does not include a recorded recitation",
        },
        ar: {
          limitation: "لا يتضمّن هذا الإصدار تسجيلات صوتية",
          gap: "تسجيلًا صوتيًا لهذا الدعاء",
        },
      } as const;

      await gotoGuide(page, 3, { lang });
      const card = page.getByTestId("step-card");
      await expect(page.getByTestId("audio-limitation")).toContainText(copy[lang].limitation);
      // D-012: the per-record sentence is gone in every language.
      await expect(card.getByTestId("audio-gap")).toHaveCount(0);
      await expect(card.getByText(copy[lang].gap)).toHaveCount(0);

      // Arabic content is invariant; the Thai meaning is the visible fallback (content fields EN/AR
      // are pending in v1) and is never blank.
      const talbiyah = DUA_BY_ID.get("dua-talbiyah")!;
      const item = card.locator('[data-dua="dua-talbiyah"]');
      expect((await item.getByTestId("arabic-text").textContent())?.trim()).toBe(talbiyah.arabic.trim());
      expect(await item.getByTestId("meaning-block").innerText()).toContain(talbiyah.translationTH);
      await expectNoPlayControl(page);
    });
  }

  test("US2-E3 — mark done, unmark, reload: the last action wins", async ({ page }) => {
    await gotoGuide(page, 3);
    const done = page.getByTestId("step-done");
    await done.click();
    await expect(done).toHaveAttribute("aria-pressed", "true");
    await done.click();
    await expect(done).toHaveAttribute("aria-pressed", "false");

    await page.reload();
    await waitForHydrated(page);
    await expect(page.getByTestId("step-done")).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });

  test("US2-E4 — step 5's long recite content scrolls with the page at 375px, never truncated", async ({
    page,
  }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px overflow claim is phone-specific");
    await gotoGuide(page, 5);
    const card = page.getByTestId("step-card");
    // The step sheet grows with its content: the document is the scroller, not the card.
    await expect(card.locator(".overflow-y-auto")).toHaveCount(0);
    const box = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);

    const lastRecite = card.getByTestId("recite-item").last();
    await lastRecite.scrollIntoViewIfNeeded();
    await expect(lastRecite).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("US2-D010 — the limitation notice is static, non-dismissible and never error-styled", async ({ page }) => {
    await gotoGuide(page, 1);
    await expectStaticNotice(page);
    await expect(page.getByTestId("audio-limitation")).not.toContainText("ลองอีกครั้ง");
    await expect(page.getByTestId("audio-limitation")).not.toContainText("Try again");
  });
});
