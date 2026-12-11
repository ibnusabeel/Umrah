import { describe, expect, it } from "vitest";
import {
  duaPages,
  duaStats,
  missingRanges,
  normalizeForSearch,
  parseThaiColumn,
  searchDuaPages,
} from "@/lib/doa-mustajab-reader";

describe("doa mustajab reader model", () => {
  it("splits Thai into numbered entries, citations and footnotes", () => {
    const { entries, notes } = parseThaiColumn(
      "15 โอ้ผู้อภิบาลของเรา เราได้อธรรมต่อตัวเรา | แน่นอนเราจะขาดทุน [จากซูเราะฮฺ อัล-อะอฺรอฟ อายะฮฺที่ 23]\n" +
        "16 โอ้พระผู้อภิบาลของฉัน [จากซูเราะฮฺฮูด]\n" +
        "15. ดุอาอฺของนบีอาดัม",
    );
    expect(notes).toHaveLength(1);
    expect(entries).toHaveLength(2);
    expect(entries[0].num).toBe("15");
    expect(entries[0].segments).toHaveLength(2);
    expect(entries[0].citation).toContain("อัล-อะอฺรอฟ");
    expect(entries[1].num).toBe("16");
  });

  it("treats a bare number line as the next du'a number", () => {
    const { entries } = parseThaiColumn("2\nมวลการสรรเสริญ [จากซูเราะฮฺฟาฏิร]\nคำแปลต่อเนื่อง");
    expect(entries[0].num).toBe("2");
    expect(entries[1].num).toBeNull();
  });

  it("keeps stats and missing ranges consistent with the pages", () => {
    expect(duaStats.total).toBe(duaPages.length);
    expect(duaStats.checked + duaStats.draft).toBe(duaStats.total);
    const ranges = missingRanges(139);
    expect(ranges.length).toBeGreaterThan(0);
    expect(ranges[0]).toBe("1–18");
  });

  it("keeps the printed numbering of Arabic-only appendix pages", () => {
    const appendix = duaPages.find((page) => page.page === 120);
    expect(appendix).toBeDefined();
    expect(appendix?.hasThai).toBe(false);
    expect(appendix?.numbers).toEqual(["145", "146", "147", "148", "149", "150", "151", "152"]);
    expect(appendix?.arabicBlocks[0].num).toBeNull();
    expect(appendix?.arabicBlocks[1].num).toBe("145");
    expect(appendix?.previewIsArabic).toBe(true);
  });

  it("uses the book's own contents titles where they exist", () => {
    const page = duaPages.find((item) => item.page === 29);
    expect(page?.title).toContain("นบีอาดัม");
    expect(page?.entries[0].title).toContain("นบีอาดัม");
    expect(page?.entries[1].title).toContain("นบีนุฮ์");
    // Du'as after the contents page have no printed name, so none is invented.
    expect(duaPages.find((item) => item.page === 119)?.title).toBeNull();
    expect(searchDuaPages("นบีอาดัม").map((hit) => hit.page)).toContain(29);
  });

  it("searches Arabic without harakat and Thai text", () => {
    expect(normalizeForSearch("الرَّحْمَٰنِ")).toBe(normalizeForSearch("الرحمن"));
    const arabicHit = searchDuaPages("الحمد لله");
    expect(arabicHit.length).toBeGreaterThan(0);
    const thaiHit = searchDuaPages("การสรรเสริญ");
    expect(thaiHit.length).toBeGreaterThan(0);
    expect(searchDuaPages("   ")).toEqual([]);
    // A printed du'a number finds the page that carries it.
    const byDuaNumber = searchDuaPages("148").map((hit) => hit.page);
    expect(byDuaNumber).toContain(120);
    expect(byDuaNumber).not.toContain(19);
  });
});