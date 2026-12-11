/**
 * WC-4 structural counts (QA-owned, T-025).
 *
 * This is the executable half of WC-4 that does NOT depend on final content values:
 * the exact *sets and counts* SPEC C-1/C-2/C-3 and DATA-MODEL X-8 require. It is green while
 * content values are still `__DRAFT__`; it does not claim WC-4 is verified. The value-level gate is
 * `tests/content-integrity.test.ts` (shape A + cross-file B + X-10), which stays red until T-014.
 *
 * `tests/content-integrity.test.ts` already asserts most counts via lib/data. This file exists so the
 * required-ID set is asserted directly and cannot be lost behind a `>= 10` length check.
 */
import { describe, expect, it } from "vitest";
import { duas, steps, places, lessons, qa, prohibitions, terms } from "@/lib/data";
import { PLACE_ID, QA_CATEGORY, REQUIRED_DUA_IDS, STEP_ID, TERM_ID } from "@/lib/schema-primitives";

describe("WC-4 structural counts (exact sets)", () => {
  it("has exactly 8 steps, step-1..step-8, stepNo 1..8", () => {
    expect(steps).toHaveLength(8);
    expect(steps.map((s) => s.id).sort()).toEqual([...STEP_ID].sort());
    expect(steps.map((s) => s.stepNo).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("has all 10 required du'a ids from SPEC C-2", () => {
    const ids = new Set(duas.map((d) => d.id));
    expect(REQUIRED_DUA_IDS).toHaveLength(10);
    expect(REQUIRED_DUA_IDS.filter((id) => !ids.has(id))).toEqual([]);
    expect(duas.length).toBeGreaterThanOrEqual(10);
  });

  it("has every curated place, one per PLACE_ID", () => {
    expect(places).toHaveLength(PLACE_ID.length);
    expect(places.map((p) => p.id).sort()).toEqual([...PLACE_ID].sort());
  });

  it("has exactly 9 ihram prohibitions", () => {
    expect(prohibitions).toHaveLength(9);
  });

  it("has exactly 4 Q&A categories, each with at least 3 questions", () => {
    expect(qa.categories).toHaveLength(4);
    expect(qa.categories.map((c) => c.id).sort()).toEqual([...QA_CATEGORY].sort());
    for (const category of qa.categories) {
      const count = qa.questions.filter((q) => q.categoryId === category.id).length;
      expect(count, `${category.id} needs >= 3 questions`).toBeGreaterThanOrEqual(3);
    }
  });

  it("has exactly 7 terminology terms, one per TERM_ID", () => {
    expect(terms).toHaveLength(7);
    expect(terms.map((t) => t.id).sort()).toEqual([...TERM_ID].sort());
  });

  it("ships at least 2 lessons, each with exactly 3 quiz questions", () => {
    expect(lessons.length).toBeGreaterThanOrEqual(2);
    for (const lesson of lessons) {
      expect(lesson.quiz.questions.length, `${lesson.id} quiz length`).toBe(3);
    }
  });
});
