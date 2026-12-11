/**
 * T-031 lessons list + reader (SPEC US-6 AC 1/2; DESIGN S-8/S-9).
 * ≥2 cards with a duration, labelled C-28 fallback, 65ch prose, sticky start-quiz and session start.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import LearnPage from "@/app/learn/page";
import { LessonReader } from "@/components/learn/LessonReader";
import { useQuizStore } from "@/stores/quiz";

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

const renderWithLang = (ui: React.ReactNode, lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      {ui}
    </I18nProvider>,
  );

beforeEach(() => {
  useQuizStore.setState({ sessions: {} });
  hoisted.push.mockClear();
  hoisted.replace.mockClear();
  hoisted.back.mockClear();
});

describe("S-8 lessons list", () => {
  it("renders at least two cards, each with a 2–3 minute duration and the quiz line", async () => {
    renderWithLang(<LearnPage />);
    const cards = await screen.findAllByTestId("lesson-card");
    expect(cards.length).toBeGreaterThanOrEqual(2);
    expect(cards[0]).toHaveTextContent("2 นาที");
    expect(cards[1]).toHaveTextContent("3 นาที");
    for (const card of cards) expect(card).toHaveTextContent("3 คำถามสั้น ๆ");
  });

  it("shows a drawn illustration on every card", async () => {
    renderWithLang(<LearnPage />);
    const cards = await screen.findAllByTestId("lesson-card");
    for (const card of cards) {
      expect(within(card).getByTestId("illustration-frame")).toBeInTheDocument();
      const src = decodeURIComponent(within(card).getByRole("img").getAttribute("src") ?? "");
      expect(src).toMatch(/\/illustrations\/lessons\/lesson-[a-z-]+\.svg/);
    }
  });
});

describe("S-9 lesson reader", () => {
  it("shows the prose at the rev10 measure, a drawn illustration and the sticky start-quiz action", () => {
    renderWithLang(<LessonReader id="lesson-ihram" />);
    const src = decodeURIComponent(screen.getByRole("img").getAttribute("src") ?? "");
    expect(src).toContain("/illustrations/lessons/lesson-ihram.svg");
    expect(screen.getByTestId("lesson-body")).toHaveClass("max-w-prose");
    expect(screen.getByTestId("lesson-body").textContent).toContain("อิห์รอมคือสภาวะ");
    const start = screen.getByTestId("lesson-start-quiz");
    expect(start).toHaveTextContent("เริ่มแบบทดสอบ");
    expect(start).toHaveClass("min-h-primary");
  });

  it("starts a session-only quiz and navigates to S-10", () => {
    renderWithLang(<LessonReader id="lesson-ihram" />);
    fireEvent.click(screen.getByTestId("lesson-start-quiz"));
    const session = useQuizStore.getState().sessions["lesson-ihram"];
    expect(session?.started).toBe(true);
    expect(session?.answers).toEqual([null, null, null]);
    expect(hoisted.push).toHaveBeenCalledWith("/learn/lesson-ihram/quiz/");
    expect(Object.keys(window.localStorage)).toHaveLength(0);
  });

  it("falls back to Thai with a visible pending note in AR UI", () => {
    renderWithLang(<LessonReader id="lesson-ihram" />, "ar");
    expect(screen.getByTestId("lesson-body").textContent).toContain("อิห์รอมคือสภาวะ");
    expect(screen.getAllByText(/قيد الإعداد/).length).toBeGreaterThan(0);
  });
});
