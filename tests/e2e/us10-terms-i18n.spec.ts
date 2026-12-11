import { test } from "@playwright/test";

/**
 * US-10 — Localized terminology tooltips + complete tri-lingual UI.
 * Owner waves: T-004 (Wave 0, dictionary), T-044 (Wave 4, tooltips), T-050/T-052, T-070..T-072.
 * The full rendered-DOM scan lives in wc5-content-states.spec.ts; these rows trace the story ACs.
 */
test.describe("US-10 Terms & tri-lingual UI", () => {
  test.skip("US10-AC1 — activating a term tooltip shows a plain-language explanation in the current UI language", async () => {
    // T-044: 7 terms (tawaf/sai/ihram/talbiyah/yamani/rukn/fidyah) on the mapped screens;
    // term.<key>.definition text is non-empty (T-070).
  });

  test.skip("US10-AC2 — tooltips are keyboard/SR operable and dismissible without a pointer", async () => {
    // T-044: Enter/Space opens, Esc/close/tap-outside dismisses, focus returns to the term,
    // aria-describedby + polite term.opened announcement.
  });

  test.skip("US10-AC3 — TH/EN/AR every primary screen has no raw key, English default or placeholder (WC-5)", async () => {
    // WC5-E2E: rendered-DOM scan per language per primary screen.
  });

  test.skip("US10-AC4 — a misspelled religious-term variant matches the term shown", async () => {
    // T-044: term map is keyed by the rendered term; a variant must not open an unrelated definition.
  });

  test.skip("US10-AC5 — AR: RTL-aware nav/alignment/icon mirroring with readable Naskh Arabic", async () => {
    // T-050/T-072: dir=rtl; nav order mirrored; chevrons mirrored; Arabic blocks never mirrored.
  });

  test.skip("US10-AC6 — language choice persists across reload; fresh install defaults to Thai", async () => {
    // T-004/T-010: seed no prefs -> Thai; switch to EN/AR -> reload -> same.
  });

  test.skip("US10-AC7 — every failure state is in the current language with a next step; no raw error text", async () => {
    // WC5-E2E states leg: storage/audio/PWA/network states; banned generic copy scan.
  });

  test.skip("US10-AC8 — missing EN/AR content shows Thai + sys.content.pending, never a blank field", async () => {
    // T-024/T-031/T-033: C-3.6 fallback on du'a/step/place content.
  });

  test.skip("US10-E1 — tooltip at a very narrow viewport is clamped, not clipped", async () => {});
  test.skip("US10-E2 — screen reader announces the tooltip description (aria-describedby)", async () => {});
  test.skip("US10-E3 — AR tooltip text is in Arabic", async () => {});
});
