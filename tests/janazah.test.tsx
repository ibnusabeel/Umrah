/**
 * S-25 janazah guide (user request: "เพิ่มส่วนวิธีการละหมาด ญะนะซะห์ พร้อมรูป และรวบรวมคำเรียกประกาศ
 * จากมัสยิด"). Covers the data contract and the two halves of the screen: the 6-step sequence with a
 * diagram per step, and the announcement vocabulary with its register + literal meaning.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { JanazahScreen } from "@/components/janazah/JanazahScreen";
import { activeTab } from "@/components/system/BottomNav";

// S-25 renders the shared AppBar, whose back control reads `useRouter()`. Same stub every other
// suite uses (settings.test.tsx, nav.test.tsx, dua-detail.test.tsx).
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/janazah/",
}));
import { janazahAnnouncements, janazahSteps, janazahVirtues, validateAll } from "@/lib/data";
import { routes } from "@/lib/routes";

const renderWithLang = (ui: React.ReactNode, lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      {ui}
    </I18nProvider>,
  );

describe("janazah.json contract", () => {
  it("passes the strict schema and keeps the steps ordered", () => {
    expect(validateAll().violations).toEqual([]);
    expect(janazahSteps.map((step) => step.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(janazahSteps.map((step) => step.id)).toEqual([
      "jnz-stand",
      "jnz-takbir-1",
      "jnz-takbir-2",
      "jnz-takbir-3",
      "jnz-takbir-4",
      "jnz-salam",
    ]);
  });

  it("gives every step a diagram, a title in three languages and prose", () => {
    for (const step of janazahSteps) {
      expect(["rows", "takbir", "folded", "salam"]).toContain(step.figure);
      expect(step.titleTH.length).toBeGreaterThan(0);
      expect(step.titleEN?.length).toBeGreaterThan(0);
      expect(step.titleAR?.length).toBeGreaterThan(0);
      expect(step.bodyTH.length).toBeGreaterThan(0);
    }
  });

  it("contains exactly the six requested announcement phrases with their Arabic wording", () => {
    expect(janazahAnnouncements).toHaveLength(6);
    const expected = [
      ["ann-mayyit-male", "الصلاة على الميت يرحمكم الله", "ละหมาดต่อผู้เสียชีวิต (ชาย) ขออัลลอฮ์ทรงเมตตาท่านทั้งหลาย"],
      ["ann-mayyit-female", "الصلاة على الميتة يرحمكم الله", "ละหมาดต่อผู้เสียชีวิต (หญิง) ขออัลลอฮ์ทรงเมตตาท่านทั้งหลาย"],
      ["ann-child-single", "الصلاة على الطفل يرحمكم الله", "ละหมาดต่อเด็กผู้เสียชีวิต ขออัลลอฮ์ทรงเมตตาท่านทั้งหลาย"],
      ["ann-deceased-many", "الصلاة على الأموات يرحمكم الله", "ละหมาดต่อผู้เสียชีวิตหลายท่าน ขออัลลอฮ์ทรงเมตตาท่านทั้งหลาย"],
      ["ann-deceased-and-children-many", "الصلاة على الأموات والأطفال يرحمكم الله", "ละหมาดต่อผู้เสียชีวิตหลายท่านและเด็กหลายคน ขออัลลอฮ์ทรงเมตตาท่านทั้งหลาย"],
      ["ann-deceased-and-one-child", "الصلاة على الأموات والطفل يرحمكم الله", "ละหมาดต่อผู้เสียชีวิตหลายท่านและเด็กหนึ่งคน ขออัลลอฮ์ทรงเมตตาท่านทั้งหลาย"],
    ];
    for (const [id, arabic, meaning] of expected) {
      const item = janazahAnnouncements.find((announcement) => announcement.id === id);
      expect(item?.phraseAR).toBe(arabic);
      expect(item?.literalTH).toBe(meaning);
      expect(item?.usageTH.length).toBeGreaterThan(0);
    }
    expect(janazahVirtues.length).toBeGreaterThanOrEqual(1);
  });
});

describe("S-25 janazah screen", () => {
  it("renders one article per step, each with a figure and a caption", () => {
    const { container } = renderWithLang(<JanazahScreen />);
    const steps = screen.getAllByTestId(/^janazah-step-/u);
    expect(steps).toHaveLength(6);
    const figures = container.querySelectorAll('[data-testid^="janazah-figure-"]');
    expect(figures).toHaveLength(6);
    expect(screen.getByTestId("janazah-step-jnz-stand")).toHaveTextContent("ผังการยืน");
    expect(screen.getByTestId("janazah-step-jnz-takbir-1")).toHaveTextContent("اللهُ أَكْبَر");
  });

  it("shows the recitation with its Thai meaning on the takbir where it is recited", () => {
    renderWithLang(<JanazahScreen />);
    const third = screen.getByTestId("janazah-step-jnz-takbir-3");
    expect(third).toHaveTextContent("اللَّهُمَّ اغْفِرْ لَهُ");
    expect(third).toHaveTextContent("ความหมาย");
  });

  it("lists the six announcement phrases with Arabic and literal meaning", () => {
    renderWithLang(<JanazahScreen />);
    const list = screen.getByTestId("janazah-announcements");
    expect(list.querySelectorAll("li")).toHaveLength(6);
    const first = screen.getByTestId("janazah-announcement-ann-mayyit-male");
    expect(first).toHaveTextContent("มัยยิตชายคนเดียว");
    expect(first).toHaveTextContent("อัศเศาะลาตุ อะลัล มัยยิติ ยัรฮัมกุมุลลอฮ์");
    expect(first).toHaveTextContent("ละหมาดต่อผู้เสียชีวิต (ชาย)");
    expect(screen.getByTestId("janazah-announcement-ann-deceased-and-one-child")).toHaveTextContent("الصلاة على الأموات والطفل يرحمكم الله");
  });

  it("localizes the steps into Arabic without a pending-content note", () => {
    renderWithLang(<JanazahScreen />, "ar");
    expect(screen.getByTestId("janazah-step-jnz-stand")).toHaveTextContent("قبل التكبيرة الأولى");
    expect(screen.queryByText(/قيد الإعداد/u)).toBeNull();
    // The footer note and the "อ่านประกอบ" block were replaced by the reward section.
    expect(screen.queryByTestId("janazah-disclaimer")).toBeNull();
    expect(screen.getByTestId("janazah-virtue-virtue-qirat")).toBeTruthy();
  });

  it("shows the reward of the prayer instead of the reading-notes block", () => {
    renderWithLang(<JanazahScreen />);
    expect(screen.queryByText("อ่านประกอบ")).toBeNull();
    expect(screen.getByText("ผลบุญและคุณค่าของละหมาดญะนาซะห์")).toBeTruthy();
    const qirat = screen.getByTestId("janazah-virtue-virtue-qirat");
    expect(qirat).toHaveTextContent("กีรอฏ");
    expect(qirat).toHaveTextContent("ภูเขาอุหุด");
    expect(screen.getByTestId("janazah-virtue-virtue-forty")).toHaveTextContent("สี่สิบ");
  });
  it("is reachable from More and lights the phone dock's More tab", () => {
    expect(routes.janazah).toBe("/janazah/");
    expect(activeTab(routes.janazah)).toBe("more");
  });
});