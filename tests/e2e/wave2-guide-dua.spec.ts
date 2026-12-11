import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, seedProgress, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll } from "./support/wave1";

/**
 * Wave 2 E2E — Step guide (S-3/S-3c) and Du'a library/detail (S-6/S-6b).
 *
 * These are executable Dev wave tests; QA's `us2-guide.spec.ts` / `us4-dua.spec.ts` placeholders
 * stay untouched for QA to replace with the full regression suite.
 *
 * Audio rows assert the D-010 no-audio v1 state: no play control, the C-31 screen notice on
 * Guide/Du'a and the C-30 permanent gap on every record. The transient unavailable/not-ready keys
 * must never render for the no-clip state (SPEC §C-5). The single-element/exclusive-playback
 * contract remains unit-tested in tests/audio.test.tsx for the v1.1 path.
 */
type StepRecord = { id: string; stepNo: number; titleTH: string };
type DuaRecord = { id: string; titleTH: string };

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;

const STEPS = readData<{ items: StepRecord[] }>("steps.json").items.sort((a, b) => a.stepNo - b.stepNo);
const DUAS = readData<{ items: DuaRecord[] }>("duas.json").items;

const TH = {
  next: "ถัดไป",
  previous: "ก่อนหน้า",
  done: "ทำแล้ว",
  limitation: "เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้",
  progress: (n: number) => `ทำแล้ว ${n}/8`,
  completeTitle: "อุมเราะห์ของคุณเสร็จสมบูรณ์ — อัลฮัมดุลลิลลาห์",
  results: (n: number) => `พบ ${n} รายการ`,
} as const;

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

async function gotoDuaLibrary(page: Page, lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto("/dua/");
  await waitForHydrated(page);
  await expect(page.getByTestId("dua-card").first()).toBeVisible();
}

async function gotoDuaDetail(page: Page, id: string, options: { from?: number; lang?: Lang } = {}): Promise<void> {
  await seedPrefs(page, options.lang ?? "th");
  const suffix = options.from ? `?from=step:${options.from}` : "";
  await page.goto(`/dua/${id}/${suffix}`);
  await waitForHydrated(page);
  await expect(page.getByTestId("arabic-text")).toBeVisible();
}

test.describe("US-2 Step guide", () => {
  test("US2-AC1 — 8 steps in canonical order, progress bar and end-disabled pager", async ({ page }) => {
    await gotoGuide(page, 1);
    await expect(page.getByText(TH.progress(0))).toBeVisible();
    await expect(page.getByRole("button", { name: TH.previous })).toBeDisabled();

    for (let stepNo = 1; stepNo <= 8; stepNo += 1) {
      await expectStep(page, stepNo);
      if (stepNo < 8) {
        await page.getByRole("button", { name: TH.next }).click();
      }
    }
    await expect(page.getByRole("button", { name: TH.next })).toBeDisabled();
  });

  test("US2-AC2/AC3/AC4 — every step renders the card contract; steps 5 and 8 match the SPEC", async ({ page }) => {
    await gotoGuide(page, 1);

    for (let stepNo = 1; stepNo <= 8; stepNo += 1) {
      await expectStep(page, stepNo);
      const card = page.getByTestId("step-card");
      expect((await card.innerText()).length).toBeGreaterThan(80);
      await expect(card.getByTestId("step-badge")).toHaveCount(1);
      await expect(card.getByTestId("step-done")).toHaveAttribute("aria-pressed", "false");
      expect(await card.getByTestId("arabic-text").count()).toBeGreaterThanOrEqual(1);
      expect(await card.getByTestId("arabic-text").first().textContent()).toMatch(/[؀-ۿ]/);
      // v2: the transliteration is gone; the Thai meaning is always rendered under the Arabic.
      await expect(card.getByTestId("meaning-block").first()).toBeVisible();
      await expect(card.getByText("ถอดเสียง")).toHaveCount(0);
      // D-012: no per-record audio surface on the step card; the notice below is the one statement.
      await expect(card.getByTestId("audio-gap")).toHaveCount(0);
      await expect(card.getByTestId("audio-button")).toHaveCount(0);
      await expect(card.getByTestId("dua-quick-play")).toHaveCount(0);
      await expect(page.getByTestId("audio-limitation")).toContainText(TH.limitation);

      if (stepNo === 5) {
        await expect(card.getByTestId("step-badge")).toContainText("บังคับ");
        expect(await card.getByTestId("recite-item").count()).toBeGreaterThanOrEqual(1);
      }
      if (stepNo === 8) {
        await expect(card.getByText("ดุอาหลังทำอุมเราะห์เสร็จ")).toBeVisible();
        await expect(card.getByTestId("step-badge")).toContainText("บังคับ");
      }

      if (stepNo < 8) await page.getByRole("button", { name: TH.next }).click();
    }
  });

  test("US2-AC5 — marking step 3 done survives reload (WC-2)", async ({ page }) => {
    await gotoGuide(page, 3);
    const done = page.getByTestId("step-done");
    await done.click();
    await expect(done).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(TH.progress(1))).toBeVisible();

    await page.reload();
    await waitForHydrated(page);
    await expect(page.getByTestId("step-done")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(TH.progress(1))).toBeVisible();
  });

  test("US2-AC6 — buttons, pager-scoped arrow keys and a dir-aware swipe all navigate", async ({ page }) => {
    await gotoGuide(page, 3);

    await page.getByRole("button", { name: TH.next }).click();
    await expectStep(page, 4);
    await page.getByRole("button", { name: TH.previous }).click();
    await expectStep(page, 3);

    await page.getByRole("button", { name: TH.next }).focus();
    await page.keyboard.press("ArrowRight");
    await expectStep(page, 4);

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

  test("US2-AC7/AC8 — no play control and no per-record audio copy on the card", async ({ page }) => {
    await gotoGuide(page, 4);
    await expect(page.locator("audio")).toHaveCount(1);
    const card = page.getByTestId("step-card");
    await expect(card.getByTestId("audio-gap")).toHaveCount(0);
    await expect(card.getByTestId("audio-button")).toHaveCount(0);
    await expect(card.getByTestId("dua-quick-play")).toHaveCount(0);
    // v2: no transliteration on the card at all.
    await expect(card.getByText("ถอดเสียง")).toHaveCount(0);
    // The transient keys must not render for the no-clip state (SPEC §C-5).
    await expect(page.getByText(/เสียงยังใช้ไม่ได้/)).toHaveCount(0);
    await expect(page.getByText("เสียงยังไม่พร้อม")).toHaveCount(0);
    await expect(page.getByText(/Something went wrong|เกิดข้อผิดพลาด/)).toHaveCount(0);
  });

  test("US2-AC9 — all 8 done shows S-3c with the next actions", async ({ page }) => {
    await gotoGuide(page, "next", { stepsDone: STEPS.map((step) => step.id) });
    const complete = page.getByTestId("guide-complete");
    await expect(complete).toBeVisible();
    await expect(complete.getByRole("heading", { level: 2 })).toHaveText(TH.completeTitle);
    await expect(complete.getByRole("link", { name: "กลับหน้าหลัก" })).toHaveAttribute("href", "/");
    await expect(complete.getByRole("button", { name: "ทบทวนขั้นตอน" })).toBeVisible();
  });

  test("US2-E3 — mark, unmark, reload: state matches the last action", async ({ page }) => {
    await gotoGuide(page, 3);
    const done = page.getByTestId("step-done");
    await done.click();
    await expect(done).toHaveAttribute("aria-pressed", "true");
    await done.click();
    await expect(done).toHaveAttribute("aria-pressed", "false");

    await page.reload();
    await waitForHydrated(page);
    await expect(page.getByTestId("step-done")).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByText(TH.progress(0))).toBeVisible();
  });

  test("US2-E4 — step 5 scrolls with the page at 375px without horizontal scroll", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "desktop-chromium-1280", "375px overflow claim is phone-specific");
    await gotoGuide(page, 5);
    const card = page.getByTestId("step-card");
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
});

test.describe("US-4 Du'a library and detail", () => {
  test("US4-AC1 — required situation chips and grouped counts", async ({ page }) => {
    await gotoDuaLibrary(page);
    await expect(page.getByTestId("situation-chips").getByRole("button")).toHaveCount(11);
    // Counts follow the data (T-037 expanded the library); only the chip set is fixed by the SPEC.
    await expect(page.getByTestId("dua-group").first()).toBeVisible();
    for (const label of ["ฏอวาฟ", "สะแอ", "ซัมซัม", "เข้ามัสยิด", "ตัลบิยะห์"]) {
      await expect(page.getByTestId("situation-chips").getByRole("button", { name: label })).toBeVisible();
    }
    // The heading carries a C-25 term trigger, so match the visible label text rather than the
    // accessible name (which also includes the trigger button's label).
    const firstGroup = page.getByTestId("dua-group").first();
    await expect(firstGroup.getByRole("heading", { level: 2 })).toContainText(/ฏอวาฟ \(\d+\)/);
  });

  test("US4-D010 — the library shows the C-31 notice once and no per-card gap; no play control", async ({ page }) => {
    await gotoDuaLibrary(page);
    await expect(page.getByTestId("audio-limitation")).toContainText(TH.limitation);
    await expect(page.getByTestId("audio-limitation")).toHaveCount(1);
    await expect(page.getByTestId("audio-limitation")).not.toHaveAttribute("role", /alert/);
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
    await expect(page.getByTestId("dua-quick-play")).toHaveCount(0);
    await expect(page.getByTestId("audio-button")).toHaveCount(0);
    await expect(page.getByText(/เสียงยังใช้ไม่ได้/)).toHaveCount(0);
    await expect(page.getByText("เสียงยังไม่พร้อม")).toHaveCount(0);
  });

  test("US4-AC2/AC8/E2 — every du'a detail has Arabic and a Thai meaning, no transliteration, no audio copy", async ({
    page,
  }) => {
    // Walks every record's detail page (28 after T-037), which exceeds the 60s default budget.
    test.setTimeout(180_000);
    for (const dua of DUAS) {
      await gotoDuaDetail(page, dua.id);
      const arabic = page.getByTestId("arabic-text");
      await expect(arabic).toHaveAttribute("dir", "rtl");
      await expect(arabic).toHaveAttribute("lang", "ar");
      expect(await arabic.textContent()).toMatch(/[؀-ۿ]/);

      // v2: the transliteration block is gone and the meaning is always on screen (no toggle).
      await expect(page.getByTestId("dua-transliteration")).toHaveCount(0);
      const meaning = page.getByTestId("dua-meaning");
      await expect(meaning).toBeVisible();
      expect((await meaning.innerText()).trim().length).toBeGreaterThan(10);

      await expect(page.getByTestId("audio-gap")).toHaveCount(0);
      await expect(page.getByTestId("audio-button")).toHaveCount(0);
      // No duration renders: it would describe a clip that does not exist (D-010).
      await expect(page.getByText(/^\d+:\d{2}$/)).toHaveCount(0);
      await expect(page.getByText(/เสียงยังใช้ไม่ได้/)).toHaveCount(0);

      const overflow = await arabic.evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
    }
  });

  test("US4-AC4/E1 — Thai and English search, trimmed, with a marked hit", async ({ page }) => {
    await gotoDuaLibrary(page);
    const search = page.getByTestId("dua-search");

    await search.fill("ซัมซัม");
    // T-037 added records that mention zamzam: the AC is "a marked hit", not "exactly one".
    await expect(page.locator('[data-testid="dua-card"][data-dua="dua-zamzam"]')).toBeVisible();
    await expect(page.locator("mark").first()).toHaveText("ซัมซัม");
    await expect(page.getByTestId("dua-result-count")).toContainText(/\d+/);

    await page.getByRole("button", { name: "ล้างคำค้นหา" }).click();
    await search.fill("zamzam");
    await expect(page.locator('[data-testid="dua-card"][data-dua="dua-zamzam"]')).toBeVisible();

    await page.getByRole("button", { name: "ล้างคำค้นหา" }).click();
    await search.fill("  ZAMZAM  ");
    await expect(page.locator('[data-testid="dua-card"][data-dua="dua-zamzam"]')).toBeVisible();
  });

  test("US4-AC5 — no-match empty state names the query and clears", async ({ page }) => {
    await gotoDuaLibrary(page);
    await page.getByTestId("dua-search").fill("zzzzz");
    await expect(page.getByText("ไม่พบดุอาอ์สำหรับ “zzzzz”")).toBeVisible();
    await page.getByRole("button", { name: "ล้างคำค้นหา" }).first().click();
    await expect(page.getByTestId("dua-card").first()).toBeVisible();
  });

  test("US4-AC6 — ?from=step:5 returns to that step in one action", async ({ page }) => {
    await gotoDuaDetail(page, "dua-black-stone", { from: 5 });
    await page.getByRole("button", { name: "กลับไปขั้นตอนที่ 5" }).click();
    await page.waitForURL("**/guide/?step=5");
    await waitForHydrated(page);
    await expectStep(page, 5);
  });

  test("US4-E3 — AR UI keeps the Arabic visible and shows the meaning in Arabic", async ({ page }) => {
    await gotoDuaDetail(page, "dua-talbiyah", { lang: "ar" });
    await expect(page.getByTestId("arabic-text")).toBeVisible();
    await expect(page.getByTestId("arabic-text")).toHaveAttribute("dir", "rtl");
    await expect(page.getByTestId("dua-meaning")).toBeVisible();
  });
});
