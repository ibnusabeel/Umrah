import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll, isDesktop } from "./support/wave1";

/**
 * US-6 — Mini lessons + 3-question quiz (S-8..S-11). QA-owned AC regression (T-025, Wave 3).
 * Data source: `data/lessons.json` (`items[].quiz.questions[].correctIndex`).
 */

type QuizQuestion = { correctIndex: number };
type Lesson = { id: string; estimatedMinutes: number; quiz: { questions: QuizQuestion[] } };

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const LESSONS = readData<{ items: Lesson[] }>("lessons.json").items;
const LESSON = LESSONS[0];

const TH = {
  startQuiz: "เริ่มแบบทดสอบ",
  passTitle: "ผ่าน! ตอบถูกทั้งหมด 3/3",
  partialTitle: "ตอบถูก 2/3 — เกือบแล้ว!",
  progress: (n: number) => `ข้อที่ ${n} จาก 3`,
} as const;

async function open(page: Page, path: string, lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto(path);
  await waitForHydrated(page);
}

async function startQuiz(page: Page): Promise<void> {
  await open(page, `/learn/${LESSON.id}/`);
  await page.getByTestId("lesson-start-quiz").click();
  await expect(page).toHaveURL(new RegExp(`/learn/${LESSON.id}/quiz/$`));
  await expect(page.getByText(TH.progress(1))).toBeVisible();
}

async function answer(page: Page, optionIndex: number): Promise<void> {
  await page.getByTestId("quiz-option").nth(optionIndex).click();
  await expect(page.getByTestId("quiz-feedback")).toBeVisible();
  await page.getByTestId("quiz-next").click();
}

test.describe("US-6 Lessons & quiz", () => {
  test("US6-AC1 — at least two lesson cards, each labelled with a 2–3 minute duration", async ({ page }) => {
    await open(page, "/learn/");
    await expect(page.getByTestId("lesson-card")).toHaveCount(LESSONS.length);
    expect(LESSONS.length).toBeGreaterThanOrEqual(2);
    for (const lesson of LESSONS) {
      expect(lesson.estimatedMinutes).toBeGreaterThanOrEqual(2);
      expect(lesson.estimatedMinutes).toBeLessThanOrEqual(3);
      const card = page.locator(`[data-lesson="${lesson.id}"]`);
      await expect(card).toContainText(`${lesson.estimatedMinutes} นาที`);
    }
  });

  test("US6-AC2 — the reader shows text, a drawn illustration and the start-quiz action", async ({ page }) => {
    await open(page, `/learn/${LESSON.id}/`);
    const art = page.getByTestId("illustration-frame").getByRole("img");
    await expect(art).toBeVisible();
    await expect.poll(() => art.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByTestId("lesson-body")).toHaveClass(/max-w-prose/);
    expect((await page.getByTestId("lesson-body").innerText()).trim().length).toBeGreaterThan(100);
    await expect(page.getByTestId("lesson-start-quiz")).toContainText(TH.startQuiz);
  });

  test("US6-AC3 — each answer gives immediate feedback and the result appears after exactly 3 questions", async ({
    page,
  }) => {
    await startQuiz(page);

    await page.getByTestId("quiz-option").nth(0).click();
    await expect(page.getByTestId("quiz-feedback")).toHaveAttribute("data-kind", "correct");
    await expect(page.getByTestId("quiz-feedback")).toContainText("ถูกต้อง!");
    await page.getByTestId("quiz-next").click();

    await expect(page.getByText(TH.progress(2))).toBeVisible();
    await page.getByTestId("quiz-option").nth(1).click();
    await expect(page.getByTestId("quiz-feedback")).toHaveAttribute("data-kind", "wrong");
    await expect(page.getByTestId("quiz-option").nth(0)).toHaveAttribute("data-state", "correct");
    await page.getByTestId("quiz-next").click();
    await expect(page).not.toHaveURL(/\/result\/$/);

    await expect(page.getByText(TH.progress(3))).toBeVisible();
    await page.getByTestId("quiz-option").nth(0).click();
    await page.getByTestId("quiz-next").click();
    await expect(page).toHaveURL(new RegExp(`/learn/${LESSON.id}/result/$`));
  });

  test("US6-AC4 — a 3/3 result says the pilgrim passed and offers เรียนบทอื่น + กลับหน้าหลัก", async ({ page }) => {
    await startQuiz(page);
    await answer(page, 0);
    await answer(page, 0);
    await answer(page, 0);

    await expect(page).toHaveURL(new RegExp(`/learn/${LESSON.id}/result/$`));
    await expect(page.getByText(TH.passTitle)).toBeVisible();
    await expect(page.getByRole("link", { name: "เรียนบทอื่น" })).toHaveAttribute("href", "/learn/");
    await expect(page.getByRole("link", { name: "กลับหน้าหลัก" })).toHaveAttribute("href", "/");
  });

  test("US6-AC5 — a partial result lists the wrong item and offers review; no shame wording or raw score", async ({
    page,
  }) => {
    await startQuiz(page);
    await answer(page, 0); // Q1 correct
    await answer(page, 1); // Q2 wrong
    await answer(page, 0); // Q3 correct

    await expect(page).toHaveURL(new RegExp(`/learn/${LESSON.id}/result/$`));
    await expect(page.getByText(TH.partialTitle)).toBeVisible();
    await expect(page.getByTestId("quiz-wrong-item")).toHaveCount(1);
    await expect(page.getByTestId("quiz-wrong-item")).toHaveAttribute("href", `/learn/${LESSON.id}/`);
    await expect(page.getByTestId("quiz-retake")).toBeVisible();

    const text = await page.locator("body").innerText();
    for (const shame of ["น่าอาย", "แย่มาก", "ผิดหมด", "โง่"]) expect(text).not.toContain(shame);
  });

  test("US6-AC6 — reloading mid-quiz returns to a safe state, never a blank page", async ({ page }) => {
    await startQuiz(page);
    await page.getByTestId("quiz-option").nth(0).click();
    await page.reload();
    await waitForHydrated(page);
    await expect(page).toHaveURL(/\/learn\/$/);
    await expect(page.getByTestId("lesson-card")).toHaveCount(LESSONS.length);
  });

  test("US6-AC7 — at 375px every answer remains tappable at >=44px", async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px tap-target claim is phone-specific");
    await startQuiz(page);
    for (const option of await page.getByTestId("quiz-option").all()) {
      const box = await option.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
    await expectNoHorizontalScroll(page);
  });

  test("US6-E1 — the result route is unreachable with 0 answered", async ({ page }) => {
    await open(page, `/learn/${LESSON.id}/result/`);
    await expect(page).toHaveURL(/\/learn\/$/);
    await expect(page.getByTestId("lesson-card")).toHaveCount(LESSONS.length);
  });

  test("US6-E2 — retake resets the answers to none", async ({ page }) => {
    await startQuiz(page);
    await answer(page, 0);
    await answer(page, 1);
    await answer(page, 0);
    await page.getByTestId("quiz-retake").click();
    await expect(page).toHaveURL(new RegExp(`/learn/${LESSON.id}/quiz/$`));
    await expect(page.getByText(TH.progress(1))).toBeVisible();
    await expect(page.getByTestId("quiz-feedback")).toHaveCount(0);
  });

  test.skip("US6-E3 — BLOCKED (T-041/T-043): lessons load from a cold offline start", () => {
    // Requires the service worker + prepare walk; no SW is registered in this wave.
  });

  test("US6-E4 — no lesson/quiz progress is persisted (session-level only)", async ({ page }) => {
    await startQuiz(page);
    await page.getByTestId("quiz-option").nth(0).click();
    const keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys.filter((key) => key.toLowerCase().includes("quiz"))).toHaveLength(0);
    expect(keys.filter((key) => key.toLowerCase().includes("lesson"))).toHaveLength(0);
  });
});
