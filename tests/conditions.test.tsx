/**
 * T-034 conditions S-14 (SPEC US-8 AC 1–5 + edge cases; DESIGN S-14).
 * Section A, exactly nine Section B cards, single-open expansion, the in-line disclaimer block,
 * the Q&A deep link and the 1/2-column RTL-safe grid.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import RulesPage from "@/app/rules/page";

const hoisted = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: hoisted.push, replace: hoisted.replace, back: hoisted.back }),
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const renderRules = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <RulesPage />
    </I18nProvider>,
  );

const cardButton = (card: HTMLElement) => within(card).getByRole("button");

beforeEach(() => {
  hoisted.push.mockClear();
  hoisted.replace.mockClear();
  hoisted.back.mockClear();
});

describe("S-14 conditions & prohibitions", () => {
  it("renders Section A conditions and exactly nine prohibition cards", async () => {
    renderRules();
    await screen.findByText("สิ่งที่ต้องมีก่อนฏอวาฟ");
    expect(screen.getByText("ข้อห้าม 9 ประการของอิห์รอม")).toBeInTheDocument();
    expect(screen.getAllByTestId("condition-card")).toHaveLength(4);
    expect(screen.getAllByTestId("prohibition-card")).toHaveLength(9);
  });

  it("shows the C-3 disclaimer in-line at Section B with a link to S-15", async () => {
    renderRules();
    const block = await screen.findByTestId("disclaimer-block");
    expect(block).toHaveTextContent("คำแนะนำทั่วไป — ไม่ใช่วินิจฉัยเฉพาะบุคคล");
    expect(within(block).getByRole("link", { name: "ดูคำแนะนำทั่วไป ›" })).toHaveAttribute(
      "href",
      "/more/about/disclaimer/",
    );
  });

  it("expands one card at a time and shows general + if-broken guidance", async () => {
    renderRules();
    const cards = await screen.findAllByTestId("prohibition-card");
    const first = cardButton(cards[0]);
    const second = cardButton(cards[1]);

    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(within(cards[0]).getByTestId("prohibition-detail")).toHaveTextContent("โดยทั่วไปแล้ว…");
    expect(within(cards[0]).getByTestId("prohibition-detail")).toHaveTextContent(
      "หากเกิดโดยไม่ตั้งใจ ให้หยุดทันที",
    );

    fireEvent.click(second);
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");
  });

  it("deep-links a prohibition to its Q&A category and question", async () => {
    renderRules();
    const cards = await screen.findAllByTestId("prohibition-card");
    const perfume = cards.find((card) => card.getAttribute("data-prohibition") === "proh-perfume");
    expect(perfume).toBeDefined();
    fireEvent.click(cardButton(perfume!));
    expect(within(perfume!).getByTestId("prohibition-qa-link")).toHaveAttribute(
      "href",
      "/qa/?cat=cat-ihram&q=qa-ihram-perfume",
    );
  });

  it("uses a 1-column / 2-column grid and wraps long titles", async () => {
    renderRules();
    const grid = await screen.findByTestId("prohibition-grid");
    expect(grid).toHaveClass("grid-cols-1");
    expect(grid).toHaveClass("sm:grid-cols-2");
    const cards = screen.getAllByTestId("prohibition-card");
    const intimacy = cards.find((card) => card.getAttribute("data-prohibition") === "proh-intimacy");
    const title = within(intimacy!).getByText("การสัมผัสทางเพศระหว่างสามีภรรยา");
    expect(title).toHaveClass("break-words");
  });

  it("renders Arabic headings and disclaimer in AR UI without arrow glyphs", async () => {
    renderRules("ar");
    await screen.findByText("محظورات الإحرام التسعة");
    expect(screen.getByText("ما يُشترط قبل الطواف")).toBeInTheDocument();
    expect(screen.getByTestId("disclaimer-block")).toHaveTextContent("إرشاد عام — ليس حكمًا شخصيًا");
    expect(document.body.textContent).not.toContain("›");
  });
});
