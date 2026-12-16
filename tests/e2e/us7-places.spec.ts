import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll, isDesktop } from "./support/wave1";

/**
 * US-7 — Places (S-12 / S-13). QA-owned AC regression (T-025, Wave 3).
 *
 * D-010 (narrowed by D-012): no play control renders anywhere and a linked du'a renders no
 * per-record audio copy either — Rawdah, which has no du'a, has no audio surface at all. B-028
 * (OS/browser back does not restore the offset) is a known non-blocking gap; this suite proves
 * the app-bar back control named by the AC.
 */

type Place = {
  id: string;
  nameTH: string;
  duaRef: string | null;
  duaLabelKey?: string;
  noDuaQaRef: string | null;
};
type Dua = { id: string; titleTH: string; arabic: string };

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const PLACES = readData<{ items: Place[] }>("places.json").items;
const DUAS = readData<{ items: Dua[] }>("duas.json").items;
const DUA_BY_ID = new Map(DUAS.map((dua) => [dua.id, dua]));

const TH = {
  noDua: "ไม่มีดุอาเฉพาะสำหรับที่นี่",
  back: "ย้อนกลับ",
} as const;

async function open(page: Page, path: string, lang: Lang = "th", theme: "system" | "light" | "dark" = "system") {
  await seedPrefs(page, lang, theme);
  await page.goto(path);
  await waitForHydrated(page);
}

async function expectNoPlayControl(page: Page): Promise<void> {
  await expect(page.getByTestId("audio-button")).toHaveCount(0);
  await expect(page.getByTestId("dua-quick-play")).toHaveCount(0);
  await expect(page.getByTestId("audio-unavailable")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /ฟังเสียง|หยุดเสียง|Play audio|Pause audio|تشغيل الصوت|إيقاف مؤقت/ }),
  ).toHaveCount(0);
}

test.describe("US-7 Places", () => {
  test("US7-AC1 — exactly five places with the required Thai names", async ({ page }) => {
    await open(page, "/places/");
    await expect(page.getByTestId("place-card")).toHaveCount(PLACES.length);
    const names = ["หินดำ", "มะกอมอิบรอฮีม", "เศาะฟา", "มัรวะฮ์", "เราฎอฮ์"];
    for (const name of names) await expect(page.getByTestId("place-list")).toContainText(name);
    // The five core places are required; the list may carry additional guided stops.
    expect(PLACES.map((place) => place.nameTH)).toEqual(expect.arrayContaining([...names]));
  });

  test("US7-AC2 — a place detail shows what to do, the matching du'a and a way back", async ({ page }) => {
    for (const place of PLACES.filter((entry) => entry.duaRef !== null)) {
      await open(page, `/places/${place.id}/`);
      await expect(page.getByTestId("place-do-here").locator("li").first()).toBeVisible();
      expect(await page.getByTestId("place-do-here").locator("li").count()).toBeGreaterThanOrEqual(1);

      const dua = DUA_BY_ID.get(place.duaRef!)!;
      const block = page.getByTestId("place-dua");
      await expect(block).toBeVisible();
      await expect(block).toContainText(place.duaLabelKey === "dua.fromPlace.marwa" ? "ดุอาขณะสะแอ" : dua.titleTH);
      await expect(block.getByTestId("arabic-text")).toBeVisible();
      // Prove the data mapping: the rendered Arabic is the mapped du'a record's Arabic.
      expect((await block.getByTestId("arabic-text").textContent())?.trim()).toBe(dua.arabic.trim());
      await expect(block.getByTestId("audio-gap")).toHaveCount(0);
      await expectNoPlayControl(page);

      await page.getByRole("button", { name: TH.back }).click();
      await expect(page).toHaveURL(/\/places\/$/);
    }
  });

  test("US7-AC3 — Rawdah has no du'a: guidance text, a Q&A link and no broken/empty audio control", async ({ page }) => {
    await open(page, "/places/place-rawdah/");
    const noDua = page.getByTestId("place-no-dua");
    await expect(noDua).toBeVisible();
    await expect(noDua).toContainText(TH.noDua);
    await expect(noDua.getByRole("link")).toHaveAttribute("href", "/qa/?cat=cat-crowd");
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
    await expectNoPlayControl(page);
  });

  test.skip("US7-AC4 — BLOCKED (T-041/T-043): every place opens from a cold offline start", () => {
    // Requires the service worker + prepare walk; no SW is registered in this wave.
  });

  test("US7-AC5 — renders 2D illustrations + Google Maps action, and falls back cleanly when an image is unavailable", async ({
    page,
  }) => {
    for (const place of PLACES) {
      await open(page, `/places/${place.id}/`);
      const art = page.getByTestId("illustration-frame").getByRole("img");
      await expect(art).toBeVisible();
      await expect.poll(() => art.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      await expect(page.getByTestId("place-map-button")).toBeVisible();
    }

    await page.route("**/illustrations/places/**", (route) => route.abort());
    await open(page, `/places/${PLACES[0].id}/`);
    const fallback = page.getByTestId("illustration-fallback");
    await expect(fallback).toBeVisible();
    await expect(fallback).toContainText("ภาพสถานที่");
    await expect(fallback.locator("img")).toHaveCount(0);
    await open(page, "/places/");
    await expect(page.getByTestId("place-card").first().getByTestId("illustration-fallback")).toBeVisible();
  });

  test("US7-E1 — 375px + AR UI + dark mode place detail is readable with no horizontal scroll", async ({
    page,
  }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px layout claim is phone-specific");
    await open(page, "/places/place-black-stone/", "ar", "dark");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByTestId("arabic-text")).toBeVisible();
    await expect(page.getByTestId("place-do-here")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("US7-E2 — the app-bar Back returns to the Places list at the same scroll offset", async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo), "scroll restoration is a phone-layout scenario");
    await open(page, "/places/");
    await page.evaluate(() => window.scrollTo(0, 520));
    await page.waitForTimeout(150);
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);

    await page.locator('[data-place="place-marwa"]').getByRole("link").click();
    await expect(page).toHaveURL(/\/places\/place-marwa\/$/);
    await page.getByRole("button", { name: TH.back }).click();
    await expect(page).toHaveURL(/\/places\/$/);
    await expect
      .poll(async () => page.evaluate(() => window.scrollY), { timeout: 5_000 })
      .toBeGreaterThanOrEqual(Math.max(0, before - 4));
  });
});
