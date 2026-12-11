import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll, isDesktop } from "./support/wave1";

/**
 * US-8 — Conditions & prohibitions (S-14). QA-owned AC regression (T-025, Wave 3).
 * Data source: `data/conditions.json` (`conditions` + exactly nine `prohibitions`).
 */

type Prohibition = {
  id: string;
  titleTH: string;
  teaserTH: string;
  generalTH: string;
  ifBrokenTH: string;
  qaRef: { categoryId: string; questionId?: string };
};

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const DATA = readData<{ conditions: { id: string }[]; prohibitions: Prohibition[] }>("conditions.json");

const TH = {
  sectionA: "สิ่งที่ต้องมีก่อนฏอวาฟ",
  sectionB: "ข้อห้าม 9 ประการของอิห์รอม",
  disclaimer: "คำแนะนำทั่วไป",
} as const;

async function open(page: Page, lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto("/rules/");
  await waitForHydrated(page);
}

test.describe("US-8 Conditions & prohibitions", () => {
  test("US8-AC1 — Section A conditions + Section B exactly nine prohibition cards", async ({ page }) => {
    await open(page);
    await expect(page.getByText(TH.sectionA)).toBeVisible();
    await expect(page.getByTestId("condition-card")).toHaveCount(DATA.conditions.length);
    expect(DATA.conditions.length).toBeGreaterThanOrEqual(1);

    await expect(page.getByText(TH.sectionB)).toBeVisible();
    await expect(page.getByTestId("prohibition-card")).toHaveCount(9);
    expect(DATA.prohibitions).toHaveLength(9);

    for (const item of DATA.prohibitions) {
      const card = page.locator(`[data-prohibition="${item.id}"]`);
      await expect(card).toBeVisible();
      await expect(card).toContainText(item.titleTH);
      // Each card carries a lucide icon (decorative) and a one-line explanation.
      await expect(card.locator("svg").first()).toBeVisible();
      await expect(card).toContainText(item.teaserTH);
    }
  });

  test("US8-AC2 — a prohibition explains itself, names the if-broken guidance and links to compensation", async ({
    page,
  }) => {
    await open(page);
    const perfume = page.locator('[data-prohibition="proh-perfume"]');
    await perfume.getByRole("button").click();
    await expect(perfume.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    const detail = perfume.getByTestId("prohibition-detail");
    await expect(detail).toContainText("โดยทั่วไปแล้ว");
    await expect(detail).toContainText(DATA.prohibitions.find((item) => item.id === "proh-perfume")!.ifBrokenTH);
    await expect(perfume.getByTestId("prohibition-qa-link")).toHaveAttribute(
      "href",
      "/qa/?cat=cat-ihram&q=qa-ihram-perfume",
    );

    // Single-open: opening another card closes the first.
    const hair = page.locator('[data-prohibition="proh-hair"]');
    await hair.getByRole("button").click();
    await expect(perfume.getByRole("button")).toHaveAttribute("aria-expanded", "false");
    await expect(hair.getByRole("button")).toHaveAttribute("aria-expanded", "true");
  });

  test("US8-AC3 — the C-3 general-guidance disclaimer is visible on the screen itself", async ({ page }) => {
    await open(page);
    const block = page.getByTestId("disclaimer-block");
    await expect(block).toBeVisible();
    await expect(block).toContainText(TH.disclaimer);
    await expect(block.getByRole("link")).toHaveAttribute("href", "/more/about/disclaimer/");
  });

  test("US8-AC4 — at 375px the nine cards form a readable grid with no truncated Thai", async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px layout claim is phone-specific");
    await open(page);
    await expect(page.getByTestId("prohibition-grid")).toHaveClass(/grid-cols-1/);
    await expectNoHorizontalScroll(page);

    for (const item of DATA.prohibitions) {
      const title = page.locator(`[data-prohibition="${item.id}"] span.break-words`).first();
      await expect(title).toHaveText(item.titleTH);
      const box = await title.evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      }));
      expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    }
  });

  test.skip("US8-AC5 — BLOCKED (T-041/T-043): the screen renders fully from a cold offline start", () => {
    // Requires the service worker + prepare walk; no SW is registered in this wave.
  });

  test("US8-E1 — the AR UI mirrors the grid and shows the Arabic disclaimer", async ({ page }) => {
    await open(page, "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByText("محظورات الإحرام التسعة")).toBeVisible();
    await expect(page.getByText("ما يُشترط قبل الطواف")).toBeVisible();
    await expect(page.getByTestId("disclaimer-block")).toContainText("إرشاد عام");
    await expect(page.getByTestId("prohibition-grid")).toHaveClass(/sm:grid-cols-2/);
    await expect(page.locator("body")).not.toContainText("›");
  });

  test("US8-E2 — the longest prohibition title wraps instead of overflowing", async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px overflow claim is phone-specific");
    await open(page);
    const longest = [...DATA.prohibitions].sort((a, b) => b.titleTH.length - a.titleTH.length)[0];
    const title = page.locator(`[data-prohibition="${longest.id}"] span.break-words`).first();
    await expect(title).toHaveText(longest.titleTH);
    const box = await title.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    await expectNoHorizontalScroll(page);
  });
});
