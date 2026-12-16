/**
 * Content-integrity test (SPEC NFR-7; DATA-MODEL §5.2).
 * Imports the schemas + `validateAll()` from lib — it never re-declares a rule (DATA-MODEL §5.2).
 *
 * T-014 filled `/data`; every gate below is now blocking (Wave 0's skips are gone by design).
 * All religious content remains DRAFT until PO's T-013 read-through: see
 * CONTENT-REVIEW-CHECKLIST.md — structure being valid is not an accuracy claim.
 */
import { describe, expect, it } from "vitest";
import { validateAll, crossFileViolations, draftViolations, steps, duas, places, lessons, qa, conditions, prohibitions, terms, audioManifest } from "@/lib/data";
import { BADGE, STEP_PLAN, PLACE_PLAN, REQUIRED_DUA_IDS, TERM_ID } from "@/lib/schema-primitives";

describe("content integrity (SPEC NFR-7)", () => {
  it("parses every file (shape A) + cross-file references (B) — lists every violation", () => {
    const { violations } = validateAll();
    if (violations.length > 0) {
      // Print the whole backlog in one run so a content author can fill it without re-running.
      console.error(`[content-integrity] ${violations.length} issue(s):\n${violations.map((v) => ` - ${v}`).join("\n")}`);
    }
    expect(violations, "content must be complete before ship (see the console list)").toEqual([]);
  });

  it("exports the typed collections the loaders rely on", () => {
    expect(steps).toHaveLength(8);
    expect(Object.keys(STEP_PLAN)).toHaveLength(8);
    expect(Object.keys(PLACE_PLAN)).toHaveLength(10);
    expect(places).toHaveLength(10);
    expect(lessons.length).toBeGreaterThanOrEqual(2);
    expect(duas.length).toBeGreaterThanOrEqual(10);
    expect(qa.categories).toHaveLength(4);
    expect(conditions.length).toBeGreaterThanOrEqual(1);
    expect(prohibitions).toHaveLength(9);
    expect(terms).toHaveLength(7);
    expect(Array.isArray(audioManifest)).toBe(true);
  });

  it("cross-file rules run as pure functions over the parsed collections", () => {
    const violations = crossFileViolations({
      steps,
      duas,
      places,
      lessons,
      qaCategories: qa.categories,
      qaQuestions: qa.questions,
      conditions,
      prohibitions,
      terms,
      audio: audioManifest,
    });
    expect(violations).toEqual([]);
  });

  it("has no draft sentinel (X-10)", () => {
    expect(draftViolations()).toEqual([]);
  });

  it("ships exactly the required du'a ids and term ids (X-8)", () => {
    const duaIds = new Set(duas.map((d) => d.id));
    for (const id of REQUIRED_DUA_IDS) expect(duaIds.has(id), id).toBe(true);
    const termIds = new Set(terms.map((t) => t.id));
    for (const id of TERM_ID) expect(termIds.has(id), id).toBe(true);
  });

  it("gives every core du'a a Thai reading for its Arabic (the reading aid is never blank)", () => {
    for (const dua of duas) {
      if (dua.situations.includes("mustajab")) continue;
      expect(dua.transliterationTH?.trim(), dua.id).toBeTruthy();
      expect(dua.transliterationTH, `${dua.id} reading must be Thai script`).toMatch(/\p{Script=Thai}/u);
    }
  });

  it("keeps exactly 9 prohibitions and 4 Q&A categories", () => {
    expect(prohibitions).toHaveLength(9);
    expect(qa.categories.map((c) => c.id)).toEqual(["cat-women", "cat-crowd", "cat-ihram", "cat-compensation"]);
    for (const category of qa.categories) {
      expect(qa.questions.filter((q) => q.categoryId === category.id).length, category.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("uses only the three SPEC C-1 badges", () => {
    const allowed = new Set<string>(BADGE);
    for (const step of steps) expect(allowed.has(step.badge), step.id).toBe(true);
  });
});
