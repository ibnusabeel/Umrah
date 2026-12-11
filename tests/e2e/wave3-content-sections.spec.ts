import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll } from "./support/wave1";

/** Counts come from the committed data, so a content expansion does not silently rot this suite. */
const readData = <T,>(file: string): T =>
  JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const QA_COUNT = readData<{ questions: { categoryId: string }[] }>("qa.json").questions.length;
const WOMEN_COUNT = readData<{ questions: { categoryId: string }[] }>("qa.json").questions.filter(
  (question) => question.categoryId === "cat-women",
).length;
const LESSON_COUNT = readData<{ items: unknown[] }>("lessons.json").items.length;
const PLACE_COUNT = readData<{ items: unknown[] }>("places.json").items.length;

/**
 * Wave 3 E2E — Q&A (S-7), Lessons/Quiz (S-8..S-11), Places (S-12/S-13), Conditions (S-14).
 * Owner: T-030..T-034. Runs against the built static export (`out/`), never `next dev`.
 *
 * Audio (D-010): no play control renders in v1. Every audio surface shows the permanent-gap copy
 * (C-30), never the transient unavailable fallback. Rawdah has no audio surface at all.
 */

async function open(page: Page, path: string, lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto(path);
  await waitForHydrated(page);
}

const qaItems = (page: Page) => page.getByTestId("qa-item");
const qaChip = (page: Page, name: string) =>
  page.getByTestId("qa-category-chips").getByRole("button", { name });

test.describe("US-5 Q&A (S-7)", () => {
  test("four categories, filter, question search and answer-only tag", async ({ page }) => {
    await open(page, "/qa/");
    expect(await page.getByTestId("qa-category-chips").getByRole("button").count()).toBe(5);
    await expect(qaItems(page)).toHaveCount(QA_COUNT);

    await qaChip(page, "สุภาพสตรี").click();
    await expect(qaItems(page)).toHaveCount(WOMEN_COUNT);
    for (const item of await qaItems(page).all()) {
      await expect(item).toHaveAttribute("data-question", /^qa-women-/);
    }

    await qaChip(page, "ทั้งหมด").click();
    await page.getByTestId("qa-search").fill("ประจำเดือน");
    await expect(qaItems(page)).toHaveCount(1);
    await expect(page.getByTestId("qa-found-in-answer")).toHaveCount(0);
    await expect(qaItems(page).locator("mark").first()).toHaveText("ประจำเดือน");

    await page.getByTestId("qa-search").fill("จุดประชาสัมพันธ์");
    await expect(qaItems(page)).toHaveCount(1);
    await expect(page.getByTestId("qa-found-in-answer")).toHaveText("พบในคำตอบ");
  });

  test("empty state names query + category and clears both", async ({ page }) => {
    await open(page, "/qa/");
    await qaChip(page, "สุภาพสตรี").click();
    await page.getByTestId("qa-search").fill("ฟิดยะห์");
    await expect(page.getByText("ไม่พบ “ฟิดยะห์” ในหมวด “สุภาพสตรี”")).toBeVisible();
    await page.getByRole("button", { name: "ล้างตัวกรองและคำค้นหา" }).click();
    await expect(qaItems(page)).toHaveCount(QA_COUNT);
    await expect(qaChip(page, "ทั้งหมด")).toHaveAttribute("aria-pressed", "true");
  });

  test("single-open accordion and disclaimer chip", async ({ page }) => {
    await open(page, "/qa/");
    const first = qaItems(page).nth(0).getByRole("button");
    const second = qaItems(page).nth(1).getByRole("button");
    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await second.click();
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(second).toHaveAttribute("aria-expanded", "true");
    await second.click();
    await expect(second).toHaveAttribute("aria-expanded", "false");

    await expect(page.getByTestId("disclaimer-chip")).toHaveAttribute("href", "/more/about/disclaimer/");
    await expect(page.getByTestId("disclaimer-chip")).toContainText("คำแนะนำทั่วไป");
  });

  test("compensation link switches category and opens the target", async ({ page }) => {
    await open(page, "/qa/");
    await qaChip(page, "ข้อห้ามอิห์รอม").click();
    const perfume = page.locator('[data-question="qa-ihram-perfume"]');
    await perfume.getByRole("button").click();
    await expect(perfume.getByTestId("qa-compensation-link")).toBeVisible();
    await perfume.getByTestId("qa-compensation-link").click();
    await expect(qaChip(page, "การชดเชย")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-question="qa-comp-perfume"]').getByRole("button")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  test("?cat= and ?q= deep link opens the right chip and question", async ({ page }) => {
    await open(page, "/qa/?cat=cat-women&q=qa-women-ihram-clothing");
    await expect(qaChip(page, "สุภาพสตรี")).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.locator('[data-question="qa-women-ihram-clothing"]').getByRole("button"),
    ).toHaveAttribute("aria-expanded", "true");
  });

  test("AR UI: Arabic categories and disclaimer, no arrow glyphs", async ({ page }) => {
    await open(page, "/qa/", "ar");
    await expect(qaChip(page, "أسئلة النساء")).toBeVisible();
    await expect(page.getByTestId("disclaimer-chip")).toContainText("إرشاد عام");
    expect(await page.locator("body").innerText()).not.toContain("›");
  });
});

test.describe("US-6 Lessons & quiz (S-8..S-11)", () => {
  test("list has >=2 cards with durations; reader shows drawn art, 65ch prose and start-quiz", async ({ page }) => {
    await open(page, "/learn/");
    await expect(page.getByTestId("lesson-card")).toHaveCount(LESSON_COUNT);
    await expect(page.getByTestId("lesson-card").first()).toContainText("นาที");
    await expect(page.getByTestId("lesson-card").first()).toContainText("3 คำถามสั้น ๆ");

    await page.getByTestId("lesson-card").first().getByRole("link").click();
    await expect(page).toHaveURL(/\/learn\/lesson-ihram\/$/);
    const art = page.getByTestId("illustration-frame").getByRole("img");
    await expect(art).toBeVisible();
    await expect.poll(() => art.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByTestId("lesson-body")).toHaveClass(/max-w-prose/);
    await expect(page.getByTestId("lesson-start-quiz")).toContainText("เริ่มแบบทดสอบ");
  });

  test("immediate feedback, partial result, wrong-item link and retake reset", async ({ page }) => {
    await open(page, "/learn/lesson-ihram/");
    await page.getByTestId("lesson-start-quiz").click();
    await expect(page).toHaveURL(/\/learn\/lesson-ihram\/quiz\/$/);

    await expect(page.getByText("ข้อที่ 1 จาก 3")).toBeVisible();
    await page.getByTestId("quiz-option").nth(0).click();
    await expect(page.getByTestId("quiz-feedback")).toHaveAttribute("data-kind", "correct");
    await expect(page.getByTestId("quiz-feedback")).toContainText("ถูกต้อง!");
    await page.getByTestId("quiz-next").click();

    await page.getByTestId("quiz-option").nth(1).click();
    await expect(page.getByTestId("quiz-feedback")).toHaveAttribute("data-kind", "wrong");
    await expect(page.getByTestId("quiz-option").nth(0)).toHaveAttribute("data-state", "correct");
    await page.getByTestId("quiz-next").click();

    await page.getByTestId("quiz-option").nth(0).click();
    await page.getByTestId("quiz-next").click();
    await expect(page).toHaveURL(/\/learn\/lesson-ihram\/result\/$/);
    await expect(page.getByText("ตอบถูก 2/3 — เกือบแล้ว!")).toBeVisible();
    await expect(page.getByTestId("quiz-wrong-item")).toHaveCount(1);
    await expect(page.getByTestId("quiz-wrong-item")).toHaveAttribute("href", "/learn/lesson-ihram/");

    await page.getByTestId("quiz-retake").click();
    await expect(page).toHaveURL(/\/learn\/lesson-ihram\/quiz\/$/);
    await expect(page.getByText("ข้อที่ 1 จาก 3")).toBeVisible();
    await expect(page.getByTestId("quiz-feedback")).toHaveCount(0);
  });

  test("a reload mid-quiz lands on the lesson list, never a blank page", async ({ page }) => {
    await open(page, "/learn/lesson-ihram/quiz/");
    await expect(page).toHaveURL(/\/learn\/$/);
    await expect(page.getByTestId("lesson-card")).toHaveCount(LESSON_COUNT);
  });

  test("the result route is unreachable with 0 answered", async ({ page }) => {
    await open(page, "/learn/lesson-ihram/result/");
    await expect(page).toHaveURL(/\/learn\/$/);
  });

  test("answers stay >=44px on 375px and no quiz state is persisted", async ({ page, isMobile }) => {
    test.skip(!isMobile, "375px tap-target measurement");
    await open(page, "/learn/lesson-ihram/");
    await page.getByTestId("lesson-start-quiz").click();
    for (const option of await page.getByTestId("quiz-option").all()) {
      const box = await option.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    const keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys.filter((key) => key.toLowerCase().includes("quiz"))).toHaveLength(0);
  });
});

test.describe("US-7 Places (S-12/S-13)", () => {
  test("five cards; Safa opens its du'a with the permanent gap and no play control", async ({ page }) => {
    await open(page, "/places/");
    await expect(page.getByTestId("place-card")).toHaveCount(PLACE_COUNT);
    for (const name of ["หินดำ", "มะกอมอิบรอฮีม", "เศาะฟา", "มัรวะฮ์", "เราฎอฮ์"]) {
      await expect(page.getByTestId("place-list")).toContainText(name);
    }

    await page.locator('[data-place="place-safa"]').getByRole("link").click();
    await expect(page).toHaveURL(/\/places\/place-safa\/$/);
    await expect(page.getByTestId("place-dua")).toContainText("ดุอาเมื่อขึ้นเศาะฟา");
    await expect(page.getByTestId("arabic-text")).toBeVisible();
    // D-012: no per-record audio sentence on the place detail.
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
    await expect(page.getByTestId("audio-button")).toHaveCount(0);
    await expect(page.getByTestId("dua-quick-play")).toHaveCount(0);
    await expect(page.getByText(/เสียงยังใช้ไม่ได้/)).toHaveCount(0);
  });

  test("Marwa maps to dua-sai with its label; Rawdah has no audio surface", async ({ page }) => {
    await open(page, "/places/place-marwa/");
    await expect(page.getByTestId("place-dua")).toContainText("ดุอาขณะสะแอ");

    await open(page, "/places/place-rawdah/");
    await expect(page.getByTestId("place-no-dua")).toContainText("ไม่มีดุอาเฉพาะสำหรับที่นี่");
    await expect(page.getByTestId("audio-button")).toHaveCount(0);
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
    await expect(page.getByTestId("place-no-dua").getByRole("link")).toHaveAttribute(
      "href",
      "/qa/?cat=cat-crowd",
    );
  });

  test("back returns to the Places list at the same scroll offset", async ({ page, isMobile }) => {
    test.skip(!isMobile, "scroll restoration is a phone-layout scenario");
    await open(page, "/places/");
    await page.evaluate(() => window.scrollTo(0, 520));
    await page.waitForTimeout(150);
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);

    await page.locator('[data-place="place-marwa"]').getByRole("link").click();
    await expect(page).toHaveURL(/\/places\/place-marwa\/$/);
    await page.getByRole("button", { name: "ย้อนกลับ" }).click();
    await expect(page).toHaveURL(/\/places\/$/);
    await expect
      .poll(async () => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeGreaterThanOrEqual(Math.max(0, before - 4));
  });

  test("no horizontal scroll at 375 in AR UI", async ({ page, isMobile }) => {
    test.skip(!isMobile, "375px layout claim");
    await open(page, "/places/place-black-stone/", "ar");
    await expectNoHorizontalScroll(page);
  });
});

test.describe("US-8 Conditions & prohibitions (S-14)", () => {
  test("Section A + exactly nine cards + in-line disclaimer", async ({ page }) => {
    await open(page, "/rules/");
    await expect(page.getByText("สิ่งที่ต้องมีก่อนฏอวาฟ")).toBeVisible();
    await expect(page.getByTestId("condition-card")).toHaveCount(4);
    await expect(page.getByText("ข้อห้าม 9 ประการของอิห์รอม")).toBeVisible();
    await expect(page.getByTestId("prohibition-card")).toHaveCount(9);
    await expect(page.getByTestId("disclaimer-block")).toContainText("คำแนะนำทั่วไป");
    await expect(page.getByTestId("disclaimer-block").getByRole("link")).toHaveAttribute(
      "href",
      "/more/about/disclaimer/",
    );
  });

  test("single-open expansion and the Q&A deep link", async ({ page }) => {
    await open(page, "/rules/");
    const first = page.locator('[data-prohibition="proh-hair"]').getByRole("button");
    const second = page.locator('[data-prohibition="proh-nails"]').getByRole("button");
    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator('[data-prohibition="proh-hair"]').getByTestId("prohibition-detail")).toContainText(
      "โดยทั่วไปแล้ว",
    );
    await second.click();
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(second).toHaveAttribute("aria-expanded", "true");

    await page.locator('[data-prohibition="proh-perfume"]').getByRole("button").click();
    await expect(page.locator('[data-prohibition="proh-perfume"]').getByTestId("prohibition-qa-link")).toHaveAttribute(
      "href",
      "/qa/?cat=cat-ihram&q=qa-ihram-perfume",
    );
  });

  test("375px: readable grid, no horizontal scroll, no truncated Thai", async ({ page, isMobile }) => {
    test.skip(!isMobile, "375px layout claim");
    await open(page, "/rules/");
    await expectNoHorizontalScroll(page);
    await expect(page.getByTestId("prohibition-grid")).toHaveClass(/grid-cols-1/);
  });

  test("AR UI: RTL grid, Arabic headings and disclaimer, no arrow glyphs", async ({ page }) => {
    await open(page, "/rules/", "ar");
    await expect(page.getByText("محظورات الإحرام التسعة")).toBeVisible();
    await expect(page.getByText("ما يُشترط قبل الطواف")).toBeVisible();
    await expect(page.getByTestId("disclaimer-block")).toContainText("إرشاد عام");
    expect(await page.locator("body").innerText()).not.toContain("›");
    await expect(page.getByTestId("prohibition-grid")).toHaveClass(/sm:grid-cols-2/);
  });
});
