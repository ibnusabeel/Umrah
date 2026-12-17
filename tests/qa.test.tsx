/**
 * T-030 Q&A S-7 (SPEC US-5 AC 1–7 + edge cases; DESIGN rev8 S-7).
 * Four categories, filter, question+answer search with `qa.foundInAnswer`, the three empty
 * variants, single-open accordion, disclaimer chip, compensation link and `?cat=`/`?q=` deep links.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import QaPage from "@/app/qa/page";
import { qa } from "@/lib/data";

const hoisted = vi.hoisted(() => ({
  params: new URLSearchParams(),
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: hoisted.push, replace: hoisted.replace, back: hoisted.back }),
  useSearchParams: () => hoisted.params,
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const renderQa = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <QaPage />
    </I18nProvider>,
  );

const chips = () => within(screen.getByTestId("qa-category-chips")).getAllByRole("button");
const questionsIn = (categoryId: string) =>
  qa.questions.filter((question) => question.categoryId === categoryId).length;

beforeEach(() => {
  hoisted.params = new URLSearchParams();
  hoisted.push.mockClear();
  hoisted.replace.mockClear();
  hoisted.back.mockClear();
});

describe("S-7 Q&A", () => {
  it("renders exactly four categories plus ทั้งหมด, with every question collapsed", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    expect(chips()).toHaveLength(5);
    expect(screen.getByRole("button", { name: "ทั้งหมด" })).toHaveAttribute("aria-pressed", "true");
    for (const label of ["สุภาพสตรี", "การปฏิบัติในฝูงชน", "ข้อห้ามอิห์รอม", "การชดเชย"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
    expect(screen.getAllByTestId("qa-item")).toHaveLength(qa.questions.length);
    for (const item of screen.getAllByTestId("qa-item")) {
      expect(within(item).getByRole("button")).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("filters to one category and back to all", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    fireEvent.click(screen.getByRole("button", { name: "สุภาพสตรี" }));
    await waitFor(() =>
      expect(screen.getAllByTestId("qa-item")).toHaveLength(questionsIn("cat-women")),
    );
    for (const item of screen.getAllByTestId("qa-item")) {
      expect(item.getAttribute("data-question")).toMatch(/^qa-women-/);
    }
    fireEvent.click(screen.getByRole("button", { name: "ทั้งหมด" }));
    await waitFor(() => expect(screen.getAllByTestId("qa-item")).toHaveLength(qa.questions.length));
  });

  it("searches question text, marks the hit and does not tag it as answer-only", async () => {
    const { container } = renderQa();
    await screen.findByTestId("qa-accordion");
    // 2026-12-10: "ประจำเดือน" now also appears in a compensation answer, so this test uses a
    // question-only phrase to keep asserting the "found in question" path.
    fireEvent.change(screen.getByTestId("qa-search"), { target: { value: "สุภาพสตรีควรทำอย่างไร" } });
    await waitFor(() => expect(screen.getAllByTestId("qa-item")).toHaveLength(1));
    expect(screen.queryByTestId("qa-found-in-answer")).not.toBeInTheDocument();
    expect(container.querySelector("mark")?.textContent).toBe("สุภาพสตรีควรทำอย่างไร");
  });

  it("matches answer text and tags the hit with qa.foundInAnswer", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    fireEvent.change(screen.getByTestId("qa-search"), { target: { value: "จุดประชาสัมพันธ์" } });
    await waitFor(() => expect(screen.getAllByTestId("qa-item")).toHaveLength(1));
    expect(screen.getByTestId("qa-item")).toHaveAttribute("data-question", "qa-crowd-lost");
    expect(screen.getByTestId("qa-found-in-answer")).toHaveTextContent("พบในคำตอบ");
  });

  it("names the query in the no-match empty state and clears it", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    fireEvent.change(screen.getByTestId("qa-search"), { target: { value: "zzzzz" } });
    await screen.findByText("ไม่พบคำถามที่ตรงกับ “zzzzz”");
    expect(screen.getByText("ลองใช้คำสั้นลง หรือเลือก “ทั้งหมด”")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ล้างตัวกรองและคำค้นหา" }));
    await waitFor(() => expect(screen.getAllByTestId("qa-item")).toHaveLength(qa.questions.length));
  });

  it("names both the query and the category when search + filter are empty", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    fireEvent.click(screen.getByRole("button", { name: "สุภาพสตรี" }));
    fireEvent.change(screen.getByTestId("qa-search"), { target: { value: "ฟิดยะห์" } });
    await screen.findByText("ไม่พบ “ฟิดยะห์” ในหมวด “สุภาพสตรี”");
    fireEvent.click(screen.getByRole("button", { name: "ล้างตัวกรองและคำค้นหา" }));
    await waitFor(() => expect(screen.getAllByTestId("qa-item")).toHaveLength(qa.questions.length));
    expect(screen.getByRole("button", { name: "ทั้งหมด" })).toHaveAttribute("aria-pressed", "true");
  });

  it("enforces single-open and collapses on a second tap", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    const items = screen.getAllByTestId("qa-item");
    const first = within(items[0]).getByRole("button");
    const second = within(items[1]).getByRole("button");

    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    const answer = within(items[0]).getByTestId("qa-answer");
    expect(answer).toBeInTheDocument();
    expect(answer).toHaveClass("max-h-[60vh]");
    expect(answer).toHaveClass("overflow-y-auto");

    fireEvent.click(second);
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-expanded", "false");
  });

  it("does not render the removed disclaimer chip", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    expect(screen.queryByTestId("disclaimer-chip")).toBeNull();
  });

  it("follows an answer's compensation link by switching category and opening the target", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    fireEvent.click(screen.getByRole("button", { name: "ข้อห้ามอิห์รอม" }));
    await waitFor(() =>
      expect(screen.getAllByTestId("qa-item")).toHaveLength(questionsIn("cat-ihram")),
    );

    const perfume = screen
      .getAllByTestId("qa-item")
      .find((item) => item.getAttribute("data-question") === "qa-ihram-perfume");
    expect(perfume).toBeDefined();
    fireEvent.click(within(perfume!).getByRole("button"));
    const link = await screen.findByTestId("qa-compensation-link");
    fireEvent.click(link);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "การชดเชย" })).toHaveAttribute("aria-pressed", "true"),
    );
    const target = screen
      .getAllByTestId("qa-item")
      .find((item) => item.getAttribute("data-question") === "qa-comp-perfume");
    expect(target).toBeDefined();
    expect(within(target!).getByRole("button")).toHaveAttribute("aria-expanded", "true");
  });

  it("opens the category and question named by ?cat= and ?q=", async () => {
    hoisted.params = new URLSearchParams("cat=cat-women&q=qa-women-ihram-clothing");
    renderQa();
    await screen.findByTestId("qa-accordion");
    expect(screen.getByRole("button", { name: "สุภาพสตรี" })).toHaveAttribute("aria-pressed", "true");
    const item = screen
      .getAllByTestId("qa-item")
      .find((candidate) => candidate.getAttribute("data-question") === "qa-women-ihram-clothing");
    expect(item).toBeDefined();
    expect(within(item!).getByRole("button")).toHaveAttribute("aria-expanded", "true");
  });

  it("renders evidence and fatwa references when a question is expanded and matches reference search", async () => {
    renderQa();
    await screen.findByTestId("qa-accordion");
    const first = screen.getAllByTestId("qa-item")[0];
    fireEvent.click(within(first).getByRole("button"));

    const refs = within(first).getByTestId("qa-references");
    expect(refs).toHaveTextContent("หลักฐานและฟัตวาอ้างอิง");
    expect(within(refs).getAllByTestId("qa-reference-item").length).toBeGreaterThanOrEqual(1);

    fireEvent.change(screen.getByTestId("qa-search"), { target: { value: "กะอ์บ์ บิน อุจญ์เราะฮ์" } });
    await waitFor(() => expect(screen.getAllByTestId("qa-item")).toHaveLength(2));
    expect(screen.getAllByTestId("qa-found-in-answer")).toHaveLength(2);
  });

  it("renders Arabic category labels and the Arabic disclaimer in AR UI", async () => {
    renderQa("ar");
    await screen.findByTestId("qa-accordion");
    expect(screen.getByRole("button", { name: "أسئلة النساء" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "الفدية والتعويض" })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("إرشاد عام — ليس حكمًا شخصيًا");
  });
});
