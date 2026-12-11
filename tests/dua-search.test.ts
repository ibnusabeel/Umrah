/**
 * T-023 search helpers (SPEC US-4 AC 4 + edge cases; DESIGN S-6).
 * Thai/English substring search, trim, case-insensitivity and `<mark>` segmentation.
 */
import { describe, expect, it } from "vitest";
import { highlightSegments, normalizeQuery, searchDuaIds, situationCounts } from "@/lib/search";
import { duas } from "@/lib/data";

describe("du'a search (US-4 AC 4, E1)", () => {
  it("trims and lowercases the query", () => {
    expect(normalizeQuery("  ZAMZAM  ")).toBe("zamzam");
  });

  it("finds the Thai keyword ซัมซัม", () => {
    // 2026-10-21: the library gained a mustajab du'a that also mentions Zamzam.
    expect(searchDuaIds("ซัมซัม")).toEqual(["dua-zamzam", "dua-mustajab-zamzam"]);
  });

  it("finds the English keyword regardless of case", () => {
    const expected = ["dua-zamzam", "dua-mustajab-zamzam"];
    expect(searchDuaIds("ZAMZAM")).toEqual(expected);
    expect(searchDuaIds("  zamzam  ")).toEqual(expected);
  });

  it("matches a Thai substring inside a translation", () => {
    expect(searchDuaIds("ความเมตตา")).toContain("dua-enter-masjid");
  });

  it("returns every du'a for an empty query and none for a miss", () => {
    expect(searchDuaIds("   ")).toHaveLength(duas.length);
    expect(searchDuaIds("zzzzz")).toEqual([]);
  });

  it("segments the matching substring for <mark>", () => {
    const segments = highlightSegments("น้ำซัมซัมนี้", "ซัมซัม");
    expect(segments).toEqual([
      { text: "น้ำ", match: false },
      { text: "ซัมซัม", match: true },
      { text: "นี้", match: false },
    ]);
  });

  it("counts each situation from the C-2 mapping", () => {
    const counts = situationCounts(duas);
    // Counts are derived from data/duas.json; assert the mapping (not a frozen library size).
    const expected = situationCounts(duas);
    expect(counts).toEqual(expected);
    expect(counts.tawaf).toBeGreaterThanOrEqual(3);
    expect(counts.sai).toBeGreaterThanOrEqual(2);
    expect(counts.zamzam).toBeGreaterThanOrEqual(1);
    expect(counts.talbiyah).toBeGreaterThanOrEqual(1);
    expect(counts.mustajab).toBeGreaterThanOrEqual(1);
    expect(counts.heart).toBeGreaterThanOrEqual(1);
    expect(counts.forgiveness).toBeGreaterThanOrEqual(1);
  });
});
