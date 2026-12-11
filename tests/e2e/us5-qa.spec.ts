import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll, isDesktop } from "./support/wave1";

/**
 * US-5 — Q&A accordion (S-7). QA-owned AC regression (T-025, Wave 3).
 * Data source: `data/qa.json` (`categories` + `questions`). The copy deck supplies AR labels.
 */

type QaQuestion = {
  id: string;
  categoryId: string;
  questionTH: string;
  answerTH: string;
  links?: { target: string; key: string }[];
};
type QaData = {
  categories: { id: string; labelTH: string }[];
  questions: QaQuestion[];
};

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const QA = readData<QaData>("qa.json");

const TH = {
  categories: ["สุภาพสตรี", "การปฏิบัติในฝูงชน", "ข้อห้ามอิห์รอม", "การชดเชย"],
  all: "ทั้งหมด",
  disclaimer: "คำแนะนำทั่วไป — ไม่ใช่วินิจฉัยเฉพาะบุคคล",
  foundInAnswer: "พบในคำตอบ",
} as const;

async function openQa(page: Page, path = "/qa/", lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto(path);
  await waitForHydrated(page);
}

const items = (page: Page) => page.getByTestId("qa-item");
const chip = (page: Page, name: string) => page.getByTestId("qa-category-chips").getByRole("button", { name });

test.describe("US-5 Q&A", () => {
  test("US5-AC1 — exactly four categories plus ทั้งหมด", async ({ page }) => {
    await openQa(page);
    const chips = page.getByTestId("qa-category-chips").getByRole("button");
    await expect(chips).toHaveCount(5);
    for (const label of TH.categories) await expect(chip(page, label)).toBeVisible();
    await expect(chip(page, TH.all)).toHaveAttribute("aria-pressed", "true");
    expect(QA.categories).toHaveLength(4);
  });

  test("US5-AC2 — a category filter shows only that category; ทั้งหมด shows every question", async ({ page }) => {
    await openQa(page);
    await expect(items(page)).toHaveCount(QA.questions.length);

    await chip(page, "สุภาพสตรี").click();
    const women = QA.questions.filter((question) => question.categoryId === "cat-women");
    await expect(items(page)).toHaveCount(women.length);
    for (const item of await items(page).all()) {
      await expect(item).toHaveAttribute("data-question", /^qa-women-/);
    }

    await chip(page, TH.all).click();
    await expect(items(page)).toHaveCount(QA.questions.length);
    await expect(chip(page, TH.all)).toHaveAttribute("aria-pressed", "true");
  });

  test("US5-AC3 — search matches the question text and marks the hit; answer-only hits are tagged", async ({ page }) => {
    await openQa(page);
    await page.getByTestId("qa-search").fill("ประจำเดือน");
    await expect(items(page)).toHaveCount(1);
    await expect(items(page).locator("mark").first()).toHaveText("ประจำเดือน");
    await expect(page.getByTestId("qa-found-in-answer")).toHaveCount(0);

    await page.getByTestId("qa-search").fill("จุดประชาสัมพันธ์");
    await expect(items(page)).toHaveCount(1);
    await expect(page.getByTestId("qa-found-in-answer")).toHaveText(TH.foundInAnswer);
  });

  test("US5-AC4 — search + filter with no results names both, offers a clear action and no raw error", async ({
    page,
  }) => {
    await openQa(page);
    await chip(page, "สุภาพสตรี").click();
    await page.getByTestId("qa-search").fill("ฟิดยะห์");
    await expect(page.getByText("ไม่พบ “ฟิดยะห์” ในหมวด “สุภาพสตรี”")).toBeVisible();
    await expect(page.getByText(/Something went wrong|เกิดข้อผิดพลาด|حدث خطأ/)).toHaveCount(0);

    await page.getByRole("button", { name: "ล้างตัวกรองและคำค้นหา" }).click();
    await expect(items(page)).toHaveCount(QA.questions.length);
    await expect(chip(page, TH.all)).toHaveAttribute("aria-pressed", "true");
  });

  test("US5-AC5 — expanding shows the answer, sets aria-expanded=true and keeps a single item open", async ({
    page,
  }) => {
    await openQa(page);
    const first = items(page).nth(0).getByRole("button");
    const second = items(page).nth(1).getByRole("button");

    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(items(page).nth(0).getByTestId("qa-answer")).toBeVisible();

    await second.click();
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(second).toHaveAttribute("aria-expanded", "true");
    await expect(items(page).nth(0).getByTestId("qa-answer")).toHaveCount(0);

    await second.click();
    await expect(second).toHaveAttribute("aria-expanded", "false");
  });

  test("US5-AC6 — the C-3 disclaimer is visible/anchored and answers read as general guidance", async ({ page }) => {
    await openQa(page);
    const disclaimer = page.getByTestId("disclaimer-chip");
    await expect(disclaimer).toBeVisible();
    await expect(disclaimer).toContainText(TH.disclaimer);
    await expect(disclaimer).toHaveAttribute("href", "/more/about/disclaimer/");

    await items(page).nth(0).getByRole("button").click();
    await expect(items(page).nth(0).getByTestId("qa-answer")).toContainText("โดยทั่วไป");
  });

  test("US5-AC7 — the women's category copy is respectful and inclusive (smoke; T-013 read-through is the gate)", async ({
    page,
  }) => {
    await openQa(page);
    await chip(page, "สุภาพสตรี").click();
    const women = QA.questions.filter((question) => question.categoryId === "cat-women");
    expect(women.length).toBeGreaterThanOrEqual(3);

    for (const question of women) {
      const combined = `${question.questionTH}\n${question.answerTH}`;
      expect(combined, `${question.id} must speak to women`).toMatch(/ผู้หญิง|สุภาพสตรี/);
      expect(combined, `${question.id} must not be male-only framing`).not.toMatch(
        /เฉพาะผู้ชาย|สำหรับผู้ชายเท่านั้น|ผู้ชายเท่านั้น/,
      );
    }

    const item = page.locator('[data-question="qa-women-ihram-clothing"]');
    await item.getByRole("button").click();
    await expect(item.getByTestId("qa-answer")).toContainText("ผู้หญิง");
  });

  test("US5-E1 — a long answer scrolls inside the accordion without hiding the controls at 375px", async ({
    page,
  }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px layout claim is phone-specific");
    await openQa(page);
    const longest = [...QA.questions].sort((a, b) => b.answerTH.length - a.answerTH.length)[0];
    const item = page.locator(`[data-question="${longest.id}"]`);
    await item.getByRole("button").click();
    const answer = item.getByTestId("qa-answer");
    await expect(answer).toHaveCSS("overflow-y", "auto");
    expect(await answer.evaluate((element) => element.clientHeight)).toBeGreaterThan(0);
    await expect(items(page).nth(1).getByRole("button")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("US5-E2 — a partial Thai word matches", async ({ page }) => {
    await openQa(page);
    await page.getByTestId("qa-search").fill("ประจำ");
    await expect(items(page).first()).toBeVisible();
    expect(await items(page).count()).toBeGreaterThanOrEqual(1);
    await expect(items(page).locator("mark").first()).toContainText("ประจำ");
  });

  test("US5-E3 — the offline no-results state is identical and makes no search network call", async ({ page }) => {
    const query = "zzzzz-no-match";
    await openQa(page);
    // The disclaimer chip is the only <Link> on S-7. Let its Next.js RSC prefetch settle before
    // the observation window opens, so a WebKit-timed prefetch cannot be mistaken for a search call.
    await page.waitForLoadState("networkidle");

    const requests: { method: string; url: string; body: string | null }[] = [];
    page.on("request", (request) =>
      requests.push({ method: request.method(), url: request.url(), body: request.postData() }),
    );

    // Instrumentation canary: prove this listener records a request issued by the page, so the
    // "no search request" assertion below cannot pass vacuously if the listener silently broke.
    await page.evaluate(() => {
      void fetch("/__qa-network-canary__").catch(() => undefined);
    });
    await expect.poll(() => requests.some((request) => request.url.includes("__qa-network-canary__"))).toBe(true);
    requests.length = 0;

    await page.context().setOffline(true);
    try {
      await page.getByTestId("qa-search").fill(query);
      await expect(page.getByText(`ไม่พบคำถามที่ตรงกับ “${query}”`)).toBeVisible();
      await expect(page.getByText(/Something went wrong|เกิดข้อผิดพลาด/)).toHaveCount(0);
    } finally {
      await page.context().setOffline(false);
    }

    // A network-backed search would either carry the query in the request or hit an API endpoint.
    // Next.js same-origin RSC link prefetches (`?_rsc=`, e.g. the disclaimer chip) are navigation
    // prefetches, not search calls — but a prefetch that carried the query would still fail.
    const origin = new URL(page.url()).origin;
    const searchRequests = requests.filter((request) => {
      if (request.url.includes(query)) return true;
      const url = new URL(request.url);
      const isRscPrefetch = url.origin === origin && url.searchParams.has("_rsc");
      return !isRscPrefetch;
    });
    expect(
      searchRequests.map((request) => `${request.method} ${request.url}${request.body ? ` body=${request.body}` : ""}`),
    ).toEqual([]);
  });

  test("US5-E4 — the AR UI shows Arabic categories and an Arabic disclaimer", async ({ page }) => {
    await openQa(page, "/qa/", "ar");
    await expect(chip(page, "أسئلة النساء")).toBeVisible();
    await expect(page.getByTestId("disclaimer-chip")).toContainText("إرشاد عام");
    await expect(page.locator("body")).not.toContainText("›");
  });
});
