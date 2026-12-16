import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedPrefs, waitForHydrated, type Lang } from "./support/helpers";
import { expectNoHorizontalScroll, isDesktop } from "./support/wave1";

/**
 * US-4 — Du'a library and detail (S-6 / S-6b). QA-owned AC regression (T-025, Wave 2).
 *
 * D-010: recitation status copy and play controls are omitted on S-6/S-6b. Transient
 * copy is never used for the no-clip state. D-012 (v2.1): the per-record C-30 gap was removed from
 * every card and detail, so these specs assert its ABSENCE. US-4 AC7 (offline audio) is DEFERRED to v1.1.
 */

type DuaRecord = {
  id: string;
  situations: string[];
  titleTH: string;
  arabic: string;
  transliterationTH: string;
  translationTH: string;
  audioRef: string | null;
};

const readData = <T>(file: string): T => JSON.parse(readFileSync(resolve(process.cwd(), "data", file), "utf8")) as T;
const DUAS = readData<{ items: DuaRecord[] }>("duas.json").items;
const STEPS = readData<{ items: { id: string; stepNo: number; reciteRefs: string[]; badge: string }[] }>(
  "steps.json",
).items;
/** The SPEC's required situation set — the chips are exactly these ten plus "ทั้งหมด". */
const REQUIRED_SITUATIONS = [
  "tawaf",
  "sai",
  "zamzam",
  "mosque-entry",
  "talbiyah",
  "black-stone",
  "safa-marwa",
  "maqam",
  "after-umrah",
  "travel",
];
/** Group count = distinct situations that at least one record carries. */
const SITUATIONS = [...new Set(DUAS.flatMap((dua) => dua.situations))];

const TH = {
  results: (n: number) => `พบ ${n} รายการ`,
} as const;

const TRANSIENT_TH = ["เสียงยังใช้ไม่ได้", "เสียงยังไม่พร้อม"];

async function gotoLibrary(page: Page, lang: Lang = "th"): Promise<void> {
  await seedPrefs(page, lang);
  await page.goto("/dua/");
  await waitForHydrated(page);
  await expect(page.getByTestId("dua-card").first()).toBeVisible();
}

async function gotoDetail(page: Page, id: string, options: { from?: number; lang?: Lang } = {}): Promise<void> {
  await seedPrefs(page, options.lang ?? "th");
  const suffix = options.from ? `?from=step:${options.from}` : "";
  await page.goto(`/dua/${id}/${suffix}`);
  await waitForHydrated(page);
  await expect(page.getByTestId("arabic-text")).toBeVisible();
}

async function expectNoPlayControl(page: Page): Promise<void> {
  await expect(page.getByTestId("audio-button")).toHaveCount(0);
  await expect(page.getByTestId("dua-quick-play")).toHaveCount(0);
  await expect(page.getByTestId("audio-unavailable")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /ฟังเสียง|หยุดเสียง|Play audio|Pause audio|تشغيل الصوت|إيقاف مؤقت/ }),
  ).toHaveCount(0);
}

test.describe("US-4 Du'a library", () => {
  test("US4-AC1 — cards are grouped/filterable by the required situations plus the C-2 records", async ({ page }) => {
    await gotoLibrary(page);
    const chips = page.getByTestId("situation-chips").getByRole("button");
    await expect(chips).toHaveCount(REQUIRED_SITUATIONS.length + 1);
    await expect(page.getByTestId("dua-group")).toHaveCount(SITUATIONS.length);

    for (const label of ["ฏอวาฟ", "สะแอ", "ซัมซัม", "เข้ามัสยิด", "ตัลบิยะห์"]) {
      await expect(page.getByTestId("situation-chips").getByRole("button", { name: label })).toBeVisible();
    }
    const tawafCount = DUAS.filter((dua) => dua.situations.includes("tawaf")).length;
    // The heading carries a C-25 term trigger, so match its visible text, not its accessible name.
    await expect(
      page.getByTestId("dua-group").first().getByRole("heading", { level: 2 }),
    ).toContainText(`ฏอวาฟ (${tawafCount})`);

    await page.getByTestId("situation-chips").getByRole("button", { name: "ซัมซัม" }).click();
    // The chip is a filter, not a search: "zamzam" now labels more than one record (T-037).
    const chipHits = DUAS.filter((dua) => dua.situations.includes("zamzam")).length;
    await expect(page.getByTestId("dua-card")).toHaveCount(chipHits);
    await expect(page.getByTestId("situation-chips").getByRole("button", { name: "ซัมซัม" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("US4-AC2 — Arabic, Thai meaning and no audio status copy; no play control", async ({ page }) => {
    // T-037 grew the library to 28 records and this AC visits every detail page, so the default
    // 60s budget no longer fits the loop.
    test.setTimeout(180_000);
    await gotoLibrary(page);
    // The default view groups by situation; a record with several situations renders in each
    // group, so the card count is >= the records while the group count equals the situations used.
    await expect(page.getByTestId("dua-group")).toHaveCount(SITUATIONS.length);
    expect(await page.getByTestId("dua-card").count()).toBeGreaterThanOrEqual(DUAS.length);
    // Every record must be represented in the grouped view, not just one card per group.
    const renderedIds = await page
      .getByTestId("dua-card")
      .evaluateAll((elements) => elements.map((element) => element.getAttribute("data-dua")));
    expect([...new Set(renderedIds)].sort()).toEqual(DUAS.map((dua) => dua.id).sort());
    await expect(page.getByTestId("audio-limitation")).toHaveCount(0);
    // D-012: the repeated per-record gap is gone — one notice per screen, none per card.
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
    for (const card of await page.getByTestId("dua-card").all()) {
      await expect(card.getByTestId("arabic-text")).toBeVisible();
    }
    await expectNoPlayControl(page);

    for (const dua of DUAS) {
      await gotoDetail(page, dua.id);
      const arabic = page.getByTestId("arabic-text");
      expect((await arabic.textContent())?.trim()).toBe(dua.arabic.trim());
      // The Thai reading sits under the Arabic; the meaning is always visible, no segment control.
      if (dua.transliterationTH) {
        expect(await page.getByTestId("dua-transliteration").textContent()).toContain(dua.transliterationTH);
      } else {
        await expect(page.getByTestId("dua-transliteration")).toHaveCount(0);
      }
      await expect(page.getByTestId("dua-meaning")).toBeVisible();
      expect((await page.getByTestId("dua-meaning").innerText()).trim().length).toBeGreaterThan(10);
      // `textContent` preserves the exact data string; `innerText` normalizes whitespace and can
      // differ across WebKit/Blink for mixed Thai/Arabic runs.
      expect(await page.getByTestId("dua-meaning").textContent()).toContain(dua.translationTH);
      await expect(page.getByTestId("audio-gap")).toHaveCount(0);
      await expectNoPlayControl(page);
      // No duration may render: it would describe a clip that does not exist (D-010).
      await expect(page.getByText(/^\d+:\d{2}$/)).toHaveCount(0);
    }
  });

  test("US4-AC3 — the C-2 integrity rule holds for every du'a and every step", async () => {
    // This mirrors the authoritative unit gate (tests/content-integrity.test.ts +
    // tests/qa-wc4-counts.test.ts) at AC level: the data the screens read is complete.
    expect(DUAS.length).toBeGreaterThanOrEqual(10);
    for (const dua of DUAS) {
      expect(dua.arabic.trim(), `${dua.id} arabic`).not.toBe("");
      expect(dua.translationTH.trim(), `${dua.id} translationTH`).not.toBe("");
      // Every core record carries a Thai reading for its Arabic (the user reads it aloud from the aid).
      if (!dua.situations.includes("mustajab")) {
        expect(dua.transliterationTH.trim(), `${dua.id} transliterationTH`).not.toBe("");
      }
      expect(dua.arabic, `${dua.id} must be Arabic script`).toMatch(/[؀-ۿ]/);
    }
    expect(STEPS).toHaveLength(8);
    for (const step of STEPS) {
      expect(step.reciteRefs.length, `${step.id} reciteRefs`).toBeGreaterThanOrEqual(1);
      expect(["mandatory", "sunnah", "caution"]).toContain(step.badge);
      for (const id of step.reciteRefs) {
        expect(DUAS.some((dua) => dua.id === id), `${step.id} -> ${id}`).toBe(true);
      }
    }
  });

  test("US4-AC4 — Thai 'ซัมซัม' and English 'zamzam' searches return the matching card", async ({ page }) => {
    await gotoLibrary(page);
    const search = page.getByTestId("dua-search");

    await search.fill("ซัมซัม");
    // T-037 added records that mention zamzam, so the rule is "the target is among the hits",
    // not "exactly one card" (the old 10-record data is what pinned it to 1).
    const zamzamCard = (): ReturnType<Page["locator"]> => page.locator('[data-testid="dua-card"][data-dua="dua-zamzam"]');
    await expect(zamzamCard()).toBeVisible();
    await expect(page.locator("mark").first()).toHaveText("ซัมซัม");
    await expect(page.getByTestId("dua-result-count")).toContainText(/\d+/);
    await expect(zamzamCard().first()).toBeVisible();

    await page.getByRole("button", { name: "ล้างคำค้นหา" }).click();
    await search.fill("zamzam");
    await expect(zamzamCard()).toBeVisible();
  });

  test("US4-AC5 — the no-match empty state names the query and offers a next step", async ({ page }) => {
    await gotoLibrary(page);
    await page.getByTestId("dua-search").fill("zzzzz");
    await expect(page.getByText("ไม่พบดุอาอ์สำหรับ “zzzzz”")).toBeVisible();
    await expect(page.getByRole("button", { name: "ล้างคำค้นหา" }).first()).toBeVisible();
    await page.getByRole("button", { name: "ล้างคำค้นหา" }).first().click();
    await expect(page.getByTestId("dua-card").first()).toBeVisible();
  });

  test("US4-AC6 — a step's recite link opens that du'a and returns to the step in one action", async ({ page }) => {
    await seedPrefs(page, "th");
    await page.goto("/guide/?step=5");
    await waitForHydrated(page);

    const blackStone = page.locator('[data-dua="dua-black-stone"]');
    await blackStone.getByRole("link", { name: "อ่านเต็ม" }).click();
    await page.waitForURL("**/dua/dua-black-stone/?from=step:5");
    await waitForHydrated(page);
    await expect(page.getByTestId("arabic-text")).toBeVisible();

    await page.getByRole("button", { name: "กลับไปขั้นตอนที่ 5" }).click();
    await page.waitForURL("**/guide/?step=5");
    await waitForHydrated(page);
    await expect(page.getByTestId("step-card")).toHaveAttribute("data-step", "5");
  });

  test.skip("US4-AC7 — DEFERRED to v1.1 (D-010): a du'a card's audio plays offline", () => {
    // No audio ships in v1. Offline text rendering remains US-9/WC-3; the audio-offline proof is
    // T-041/T-060 on the v1.1 path. This row is deferred, never reported as pass.
  });

  test("US4-AC8 — at 375px the Arabic is right-aligned, Scheherazade-sized and never overflows", async ({ page }, testInfo) => {
    test.skip(isDesktop(testInfo), "375px Arabic layout claim is phone-specific");
    await gotoDetail(page, "dua-talbiyah");
    const arabic = page.getByTestId("arabic-text");
    await expect(arabic).toHaveAttribute("dir", "rtl");
    await expect(arabic).toHaveAttribute("lang", "ar");
    const styles = await arabic.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        fontFamily: computed.fontFamily,
        textAlign: computed.textAlign,
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      };
    });
    // D-012: next/font localFont emits a hashed Scheherazade family (`__scheherazade_xxx`) whose
    // named fallback is "Scheherazade New"; accept either, but never a fallback-only stack.
    expect(styles.fontFamily).toMatch(/scheherazade/i);
    expect(styles.textAlign).toBe("right");
    expect(styles.scrollWidth).toBeLessThanOrEqual(styles.clientWidth + 1);
    await expectNoHorizontalScroll(page);
  });

  test("US4-E1 — leading/trailing search spaces are trimmed", async ({ page }) => {
    await gotoLibrary(page);
    await page.getByTestId("dua-search").fill("  ZAMZAM  ");
    await expect(page.locator('[data-testid="dua-card"][data-dua="dua-zamzam"]')).toBeVisible();
  });

  test("US4-E2 — no bundled recording renders no audio surface, never the transient unavailable note", async ({
    page,
  }) => {
    await gotoDetail(page, "dua-zamzam");
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
    await expect(page.getByTestId("dua-meaning")).toBeVisible();
    await expect(page.getByTestId("arabic-text")).toBeVisible();
    for (const transient of TRANSIENT_TH) await expect(page.getByText(transient)).toHaveCount(0);
  });

  test("US4-E3 — the AR UI never hides the Arabic and shows the meaning in Arabic", async ({ page }) => {
    await gotoDetail(page, "dua-talbiyah", { lang: "ar" });
    await expect(page.getByTestId("arabic-text")).toBeVisible();
    await expect(page.getByTestId("arabic-text")).toHaveAttribute("dir", "rtl");
    // The reading aid stays Thai in the AR UI, under its Arabic label.
    await expect(page.getByTestId("dua-transliteration")).toBeVisible();
    await expect(page.getByText("النقل الصوتي")).toBeVisible();
    await expect(page.getByTestId("dua-meaning")).toBeVisible();
    await expect(page.getByTestId("audio-gap")).toHaveCount(0);
  });

  test("US4-E4 — Thai/English substring search is the requirement; Arabic search is out of scope", async ({ page }) => {
    await gotoLibrary(page);
    const search = page.getByTestId("dua-search");
    await search.fill("หินดำ");
    await expect(page.getByTestId("dua-card").first()).toBeVisible();
    await expect(page.getByText(/พบ \d+ รายการ/)).toBeVisible();
    await page.getByRole("button", { name: "ล้างคำค้นหา" }).click();
    await search.fill("talbiyah");
    await expect(page.locator('[data-testid="dua-card"][data-dua="dua-talbiyah"]')).toBeVisible();
  });
});
