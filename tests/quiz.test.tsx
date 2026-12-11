/**
 * T-032 quiz S-10/S-11 (SPEC US-6 AC 3–7 + edge cases; DESIGN S-10/S-11).
 * Immediate feedback, the three result branches, wrong-item links, retake, the 0-answered guard,
 * ≥56px answers and the session-only (never persisted) answer sheet.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { QuizRunner } from "@/components/learn/QuizRunner";
import { QuizResult } from "@/components/learn/QuizResult";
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

const setAnswers = (answers: (number | null)[]) =>
  useQuizStore.setState({ sessions: { "lesson-ihram": { started: true, answers } } });

beforeEach(() => {
  useQuizStore.setState({ sessions: {} });
  hoisted.push.mockClear();
  hoisted.replace.mockClear();
  hoisted.back.mockClear();
});

describe("S-10 quiz question", () => {
  it("answers Q1 with immediate correct feedback, then advances", () => {
    useQuizStore.getState().start("lesson-ihram", 3);
    renderWithLang(<QuizRunner id="lesson-ihram" />);

    expect(screen.getByText("ข้อที่ 1 จาก 3")).toBeInTheDocument();
    const options = screen.getAllByTestId("quiz-option");
    expect(options).toHaveLength(3);
    for (const option of options) expect(option).toHaveClass("min-h-primary");

    fireEvent.click(options[0]);
    const feedback = screen.getByTestId("quiz-feedback");
    expect(feedback).toHaveAttribute("data-kind", "correct");
    expect(feedback).toHaveTextContent("ถูกต้อง!");
    expect(feedback).toHaveTextContent("การเนียตคือความตั้งใจในใจ");
    for (const option of screen.getAllByTestId("quiz-option")) expect(option).toBeDisabled();

    fireEvent.click(screen.getByTestId("quiz-next"));
    expect(screen.getByText("ข้อที่ 2 จาก 3")).toBeInTheDocument();
    expect(screen.getByText("ข้อใดเป็นข้อห้ามขณะครองอิห์รอม")).toBeInTheDocument();
  });

  it("marks a wrong answer, shows the why and marks the correct option", () => {
    useQuizStore.getState().start("lesson-ihram", 3);
    renderWithLang(<QuizRunner id="lesson-ihram" />);
    fireEvent.click(screen.getAllByTestId("quiz-option")[0]);
    fireEvent.click(screen.getByTestId("quiz-next"));

    const options = screen.getAllByTestId("quiz-option");
    fireEvent.click(options[1]);
    const feedback = screen.getByTestId("quiz-feedback");
    expect(feedback).toHaveAttribute("data-kind", "wrong");
    expect(feedback).toHaveTextContent("ยังไม่ใช่ —");
    expect(feedback).toHaveTextContent("การดื่มน้ำไม่ใช่ข้อห้ามอิห์รอม");
    expect(screen.getAllByTestId("quiz-option")[0]).toHaveAttribute("data-state", "correct");
    expect(screen.getAllByTestId("quiz-option")[1]).toHaveAttribute("data-state", "wrong");
  });

  it("offers ดูผลลัพธ์ after exactly three answers and navigates to S-11", () => {
    useQuizStore.getState().start("lesson-ihram", 3);
    renderWithLang(<QuizRunner id="lesson-ihram" />);
    for (let question = 0; question < 3; question += 1) {
      fireEvent.click(screen.getAllByTestId("quiz-option")[0]);
      const next = screen.getByTestId("quiz-next");
      if (question < 2) expect(next).toHaveTextContent("ข้อถัดไป");
      else expect(next).toHaveTextContent("ดูผลลัพธ์");
      fireEvent.click(next);
    }
    expect(hoisted.push).toHaveBeenCalledWith("/learn/lesson-ihram/result/");
  });

  it("returns to the lesson list when there is no session (reload mid-quiz)", async () => {
    renderWithLang(<QuizRunner id="lesson-ihram" />);
    await waitFor(() => expect(hoisted.replace).toHaveBeenCalledWith("/learn/"));
  });

  it("never writes quiz state to storage", () => {
    useQuizStore.getState().start("lesson-ihram", 3);
    renderWithLang(<QuizRunner id="lesson-ihram" />);
    fireEvent.click(screen.getAllByTestId("quiz-option")[0]);
    expect(Object.keys(window.localStorage)).toHaveLength(0);
  });
});

describe("S-11 quiz result", () => {
  it("pass branch: 3/3 with another-lesson and home actions", () => {
    setAnswers([0, 0, 0]);
    renderWithLang(<QuizResult id="lesson-ihram" />);
    expect(screen.getByText("ผ่าน! ตอบถูกทั้งหมด 3/3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "เรียนบทอื่น" })).toHaveAttribute("href", "/learn/");
    expect(screen.getByRole("link", { name: "กลับหน้าหลัก" })).toHaveAttribute("href", "/");
    expect(screen.queryByTestId("quiz-wrong-list")).not.toBeInTheDocument();
  });

  it("partial branch: 2/3 lists the missed question and links back to the lesson", () => {
    setAnswers([0, 1, 0]);
    renderWithLang(<QuizResult id="lesson-ihram" />);
    expect(screen.getByText("ตอบถูก 2/3 — เกือบแล้ว!")).toBeInTheDocument();
    const wrong = screen.getAllByTestId("quiz-wrong-item");
    expect(wrong).toHaveLength(1);
    expect(wrong[0]).toHaveTextContent("ข้อที่ 2:");
    expect(wrong[0]).toHaveAttribute("href", "/learn/lesson-ihram/");
    expect(screen.getByTestId("quiz-retake")).toHaveTextContent("ลองใหม่");
  });

  it("zero branch: no shame wording, read-lesson action and retake", () => {
    setAnswers([1, 1, 1]);
    renderWithLang(<QuizResult id="lesson-ihram" />);
    expect(screen.getByText("ตอบถูก 0/3 — กลับไปอ่านบทเรียนก่อนนะ")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "อ่านบทเรียน" })).toHaveAttribute("href", "/learn/lesson-ihram/");
    expect(screen.getByTestId("quiz-retake")).toBeInTheDocument();
    expect(screen.queryByText(/น่าอาย|แย่มาก|ผิดหมด|ไม่ได้เรื่อง/)).not.toBeInTheDocument();
  });

  it("retake resets every answer and returns to Q1", () => {
    setAnswers([0, 1, 0]);
    renderWithLang(<QuizResult id="lesson-ihram" />);
    fireEvent.click(screen.getByTestId("quiz-retake"));
    expect(useQuizStore.getState().sessions["lesson-ihram"].answers).toEqual([null, null, null]);
    expect(hoisted.push).toHaveBeenCalledWith("/learn/lesson-ihram/quiz/");
  });

  it("is unreachable with 0 answered: the guard redirects to S-10", async () => {
    setAnswers([null, null, null]);
    renderWithLang(<QuizResult id="lesson-ihram" />);
    await waitFor(() => expect(hoisted.replace).toHaveBeenCalledWith("/learn/lesson-ihram/quiz/"));
    expect(screen.queryByText("ผ่าน! ตอบถูกทั้งหมด 3/3")).not.toBeInTheDocument();
  });
});
