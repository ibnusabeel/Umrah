/**
 * T-022 Step guide (SPEC US-2 AC 1–10; DESIGN S-3/S-3c).
 * Component-level proof of the card contract, entry rule, pager/keyboard/swipe, persistence and
 * the completion state. The browser-level walk lives in tests/e2e/wave2-guide-dua.spec.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { StepCard } from "@/components/guide/StepCard";
import { GuideScreen } from "@/components/guide/GuideScreen";
import { useProgressStore } from "@/stores/progress";
import { getStep } from "@/lib/data";

const replaceMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const setProgress = (patch: Partial<{ stepsDone: string[]; hydrated: boolean }>) => {
  useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: true, hydratedAt: 1, ...patch });
};

const renderWithProviders = (ui: React.ReactNode, lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <AudioProvider>{ui}</AudioProvider>
    </I18nProvider>,
  );

const renderCard = (stepNo: number, done = false, onToggleDone = vi.fn()) =>
  renderWithProviders(<StepCard step={getStep(stepNo)!} done={done} onToggleDone={onToggleDone} />);

beforeEach(() => {
  setProgress({});
  replaceMock.mockClear();
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn(() => Promise.resolve()),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: vi.fn() });
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: vi.fn() });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("C-7 StepCard (US-2 AC 2–4)", () => {
  it("renders title, summary, Arabic + Thai meaning (no transliteration), one badge and the done toggle", () => {
    renderCard(3);
    expect(screen.getByRole("heading", { name: "ตัลบิยะห์" })).toBeInTheDocument();
    expect(screen.getAllByTestId("recite-item")).toHaveLength(1);
    expect(screen.getAllByTestId("arabic-text")[0].textContent).toMatch(/[؀-ۿ]/);
    // v2: the transliteration is removed from the recite block; the meaning stays.
    expect(screen.queryByText("ถอดเสียง")).toBeNull();
    expect(screen.getByText("ความหมาย")).toBeInTheDocument();
    expect(screen.getAllByTestId("step-badge")).toHaveLength(1);
    expect(screen.getByTestId("step-badge")).toHaveTextContent("สุนัต");
    expect(screen.getByTestId("step-done")).toHaveAttribute("aria-pressed", "false");
  });

  it("step 5 shows the mandatory badge, three recite items and the rules link", () => {
    renderCard(5);
    expect(screen.getByTestId("step-badge")).toHaveTextContent("บังคับ");
    expect(screen.getAllByTestId("recite-item")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /กฎก่อนฏอวาฟ/ })).toHaveAttribute("href", "/rules/");
  });

  it("step 8 shows the after-umrah du'a and its badge", () => {
    renderCard(8);
    expect(screen.getByText("ดุอาหลังทำอุมเราะห์เสร็จ")).toBeInTheDocument();
    expect(screen.getByTestId("step-badge")).toHaveTextContent("บังคับ");
  });

  it("renders no audio surface on the step card (D-012) and no play control (D-010)", () => {
    renderCard(3);
    expect(screen.queryByTestId("audio-button")).toBeNull();
    expect(screen.queryByTestId("audio-gap")).toBeNull();
    expect(screen.queryByText(/เวอร์ชันนี้ยังไม่มีเสียงอ่าน/)).toBeNull();
    expect(screen.queryByText(/เสียงยังใช้ไม่ได้/)).toBeNull();
  });

  it("toggles done through aria-pressed", () => {
    const onToggle = vi.fn();
    renderCard(3, false, onToggle);
    fireEvent.click(screen.getByTestId("step-done"));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe("S-3 GuideScreen (US-2 AC 1, 5–9)", () => {
  it("opens ?step=3 on step 3 with the progress bar and pager", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    expect(screen.getByRole("heading", { name: "ตัลบิยะห์" })).toBeInTheDocument();
    expect(screen.getByText("ทำแล้ว 0/8")).toBeInTheDocument();
    expect(screen.getByTestId("step-pager")).toHaveTextContent("3/8");
  });

  it("?step=next opens the next incomplete step", () => {
    setProgress({ stepsDone: ["step-1", "step-2"] });
    renderWithProviders(<GuideScreen stepParam="next" />);
    expect(screen.getByRole("heading", { name: "ตัลบิยะห์" })).toBeInTheDocument();
  });

  it("Next/Previous buttons navigate and update the deep link", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    fireEvent.click(screen.getByRole("button", { name: "ถัดไป" }));
    expect(replaceMock).toHaveBeenCalledWith("/guide/?step=4");
    expect(screen.getByRole("heading", { name: "เข้ามัสยิด (Masjid al-Haram)" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ก่อนหน้า" }));
    expect(replaceMock).toHaveBeenLastCalledWith("/guide/?step=3");
  });

  it("arrow keys work only from inside the pager", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    const pager = screen.getByTestId("step-pager");
    fireEvent.keyDown(pager, { key: "ArrowRight" });
    expect(replaceMock).toHaveBeenCalledWith("/guide/?step=4");

    // Outside the pager, the same key must not navigate.
    replaceMock.mockClear();
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("a horizontal swipe on the card navigates (dir-aware)", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    const surface = screen.getByTestId("step-swipe");
    fireEvent.pointerDown(surface, { clientX: 300, clientY: 100, pointerId: 1, pointerType: "touch" });
    fireEvent.pointerUp(surface, { clientX: 50, clientY: 100, pointerId: 1, pointerType: "touch" });
    expect(replaceMock).toHaveBeenCalledWith("/guide/?step=2");
  });

  it("marks done, persists it in the store, and unmarks it again", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    fireEvent.click(screen.getByTestId("step-done"));
    expect(useProgressStore.getState().stepsDone).toContain("step-3");
    expect(screen.getByText("ทำแล้ว 1/8")).toBeInTheDocument();
    expect(screen.getByTestId("step-done")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByTestId("step-done"));
    expect(useProgressStore.getState().stepsDone).not.toContain("step-3");
    expect(screen.getByText("ทำแล้ว 0/8")).toBeInTheDocument();
  });

  it("shows the C-31 limitation notice above the step content and no play control", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    const notice = screen.getByTestId("audio-limitation");
    expect(notice).toHaveAttribute("data-screen", "guide");
    expect(notice).toHaveTextContent("เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้");
    expect(notice).not.toHaveAttribute("role");
    expect(notice).not.toHaveAttribute("aria-live");
    expect(screen.queryByTestId("audio-button")).toBeNull();
    expect(screen.queryByLabelText(/ฟังเสียง/)).toBeNull();
  });

  it("does not render the transient unavailable/not-ready copy for the no-clip state", () => {
    renderWithProviders(<GuideScreen stepParam="3" />);
    expect(screen.queryByText(/เสียงยังใช้ไม่ได้/)).toBeNull();
    expect(screen.queryByText("เสียงยังไม่พร้อม")).toBeNull();
  });

  it("shows S-3c only when all 8 are done, reached via ?step=next", async () => {
    setProgress({ stepsDone: ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "step-7", "step-8"] });
    renderWithProviders(<GuideScreen stepParam="next" />);
    const complete = await screen.findByTestId("guide-complete");
    expect(complete).toHaveTextContent("อุมเราะห์ของคุณเสร็จสมบูรณ์");
    expect(screen.getByRole("link", { name: "กลับหน้าหลัก" })).toHaveAttribute("href", "/");
  });

  it("marking step 8 done reveals S-3c immediately", async () => {
    setProgress({ stepsDone: ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "step-7"] });
    renderWithProviders(<GuideScreen stepParam="8" />);
    fireEvent.click(screen.getByTestId("step-done"));
    expect(useProgressStore.getState().stepsDone).toHaveLength(8);
    await waitFor(() => expect(screen.getByTestId("guide-complete")).toBeInTheDocument());
  });
});
