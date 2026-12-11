import { test } from "@playwright/test";
import {
  EXTENDED_SCREENS,
  PRIMARY_SCREENS,
  findChromeDefects,
  findUntranslatedEnglish,
  renderedStrings,
  seedPrefs,
  waitForHydrated,
} from "./support/helpers";

/**
 * WC-5 — every state speaks the pilgrim's language, on every primary screen, in TH/EN/AR.
 *
 * Scan scope (DESIGN §Content vs chrome split): chrome completeness + absence of raw keys,
 * placeholders, draft sentinels and banned generic errors. Missing EN/AR *content* is allowed only
 * with the visible `sys.content.pending` fallback (C-3.6), so the scan asserts either translated
 * content or that note — never a blank field.
 *
 * Run post-hydration only (DESIGN rev4 note 1); pre-hydration HTML is intentionally a neutral Thai
 * shell and would produce false positives.
 */
const LANGS = ["th", "en", "ar"] as const;

for (const lang of LANGS) {
  test.skip(`WC5-SCAN-${lang.toUpperCase()} — primary screens: no raw keys/placeholders/__DRAFT__/banned copy`, async ({ page }) => {
    await seedPrefs(page, lang);
    for (const screen of [...PRIMARY_SCREENS, ...EXTENDED_SCREENS]) {
      await page.goto(screen.path);
      await waitForHydrated(page);
      const text = await renderedStrings(page);
      const defects = [...findChromeDefects(text, lang), ...findUntranslatedEnglish(text, lang)];
      // assert defects === [] with a message naming screen.id + screen.name + each defect.
    }
  });
}

test.skip("WC5-ARROWS — AR UI contains no › ‹ ← → glyphs (chevrons are icons, not copy)", async ({ page }) => {
  await seedPrefs(page, "ar");
  for (const screen of [...PRIMARY_SCREENS, ...EXTENDED_SCREENS]) {
    await page.goto(screen.path);
    await waitForHydrated(page);
    const text = await renderedStrings(page);
    // assert no banned glyph; report screen + glyph.
  }
});

test.skip("WC5-STATES-EMPTY — du'a search empty and Q&A no-result states name the query and offer a next step", async ({ page }) => {
  // T-023/T-030: type a no-match query in TH/EN/AR; assert dua.search.empty.* / qa.empty.* copy,
  // clear/browse actions, and no blank screen.
});

test.skip("WC5-STATES-ERROR — each screen's error state uses its deck key, never a generic message", async ({ page }) => {
  // T-010..T-034: abort the route's data/chunk to force the error boundary where reachable; assert
  // guide.error / dua.error / qa.error / lessons.error / place.error / conditions.error /
  // counter.error / sys.error.* and the banned strings are absent.
});

test.skip("WC5-STATES-COMPLETION — tawaf 7/7, sa'i 7/7, all 8 steps and quiz pass each show the deck's completion copy", async ({ page }) => {
  // T-011/T-022/T-032: seed the completed states; assert counter.complete.*, guide.complete.*,
  // home.complete.ribbon, quiz.result.pass.* in the current language.
});

test.skip("WC5-STATES-OFFLINE — offline notice is sys.offline.notice / S-17 copy, never a raw browser error", async ({ page }) => {
  // T-012/T-062: go offline; assert sys.offline.notice on content screens and S-17 on a cold miss.
});

test.skip("WC5-CONTENT-PENDING — a missing EN/AR content field shows Thai + sys.content.pending, never blank", async ({ page }) => {
  // T-024/T-031/T-033: seed a record with a blank EN field (test fixture only) or use a known
  // blank field; assert the Thai value is visible and the pending note is rendered.
});
