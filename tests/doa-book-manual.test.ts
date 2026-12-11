import { describe, expect, it } from "vitest";
import { manualPages, manualPagesSchema } from "@/lib/doa-book-manual";

describe("manual book transcription", () => {
  it("accepts partial, out-of-order pages with Arabic and Thai", () => {
    expect(manualPagesSchema.safeParse([{ page: 24, arabic: "بِسْمِ اللَّهِ", thai: "" }, { page: 2, arabic: "", thai: "ข้อความ" }]).success).toBe(true);
  });
  it("rejects duplicate or invalid page numbers and malformed text", () => {
    expect(manualPagesSchema.safeParse([{ page: 1, arabic: "أ", thai: "" }, { page: 1, arabic: "", thai: "" }]).success).toBe(false);
    expect(manualPagesSchema.safeParse([{ page: 0, arabic: "", thai: "" }]).success).toBe(false);
    expect(manualPagesSchema.safeParse([{ page: 140, arabic: "", thai: "" }]).success).toBe(false);
    expect(manualPagesSchema.safeParse([{ page: 1, arabic: null, thai: "" }]).success).toBe(false);
  });
  it("covers the body and the Arabic appendix without claiming the end matter", () => {
    const pages = new Set(manualPages.map((p) => p.page));
    expect(pages.size).toBe(manualPages.length);
    for (let page = 19; page <= 135; page += 1) expect(pages.has(page)).toBe(true);
    expect(pages.has(138)).toBe(true);
    // 136 is a section heading, 137 the Thai end note, 139 a blank leaf.
    expect([136, 137, 139].some((page) => pages.has(page))).toBe(false);
    expect(manualPages.find((p) => p.page === 131)?.arabic.length).toBeGreaterThan(1000);
  });
  it("marks appendix pages as unchecked drafts", () => {
    for (const page of manualPages.filter((p) => p.page >= 119)) {
      expect(page.thai).toBe("");
      expect(page.reviewStatus).toBe("draft");
    }
  });
});
