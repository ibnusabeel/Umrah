/**
 * S-4/S-5 Counter (T-011; SPEC US-3 AC 1–14; WC-2).
 * Focuses on the D-004 `boundariesOnly` behaviour, hydration queue, reset isolation and the
 * storage-not-saved chip. The pure truth table lives in tests/counter-policy.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { OfflineProvider } from "@/components/system/OfflineProvider";
import { CounterScreen } from "@/components/counter/CounterScreen";
import { useProgressStore } from "@/stores/progress";

const replaceMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(""),
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const setProgress = (patch: Partial<{ tawaf: number; sai: number; stepsDone: string[]; hydrated: boolean }>) => {
  useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: true, hydratedAt: 1, ...patch });
};

const renderCounter = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <OfflineProvider>
      <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
        <CounterScreen />
      </I18nProvider>
    </OfflineProvider>,
  );

const incrementButton = () => screen.getByRole("button", { name: /เพิ่มรอบฏอวาฟหนึ่งรอบ/ });
const decrementButton = () => screen.getByRole("button", { name: /ลดรอบหนึ่งรอบ/ });

beforeEach(() => {
  setProgress({});
  window.sessionStorage.clear();
  replaceMock.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("hydration (DESIGN S-4; WC-2)", () => {
  it("shows — (never 0) until rehydration and queues taps in memory", () => {
    setProgress({ hydrated: false, tawaf: 4 });
    const incrementSpy = vi.spyOn(useProgressStore.getState(), "increment");
    renderCounter();
    // S-4: nothing is claimed before rehydration — the numeral is an em dash, never a bare "0"
    // (which reads as a count) and never the stored count.
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("0")).toBeNull();
    expect(screen.queryByText("4")).toBeNull();

    fireEvent.click(incrementButton());
    fireEvent.click(incrementButton());
    expect(useProgressStore.getState().tawaf).toBe(4); // no write before hydration
    expect(incrementSpy).not.toHaveBeenCalled();

    act(() => {
      useProgressStore.setState({ hydrated: true });
    });
    expect(useProgressStore.getState().tawaf).toBe(6);
    expect(incrementSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText("6")).toBeInTheDocument();
  });
});

describe("+1 (US-3 AC 2–4)", () => {
  it("increments exactly one per press", () => {
    renderCounter();
    fireEvent.click(incrementButton());
    expect(useProgressStore.getState().tawaf).toBe(1);
  });

  it("never exceeds 7 and shows the at-cap hint", () => {
    setProgress({ tawaf: 7 });
    renderCounter();
    fireEvent.click(incrementButton());
    expect(useProgressStore.getState().tawaf).toBe(7);
    expect(screen.getByText(/นับครบ 7 รอบแล้ว/)).toBeInTheDocument();
  });

  it("shows the completion banner with the step-6 link", () => {
    setProgress({ tawaf: 7 });
    renderCounter();
    expect(screen.getByText("ฏอวาฟครบ 7 รอบแล้ว")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ไปที่ขั้นตอนที่ 6 ›" })).toHaveAttribute("href", "/guide/?step=6");
  });
});

describe("−1 boundariesOnly (D-004; US-3 AC 5, 9)", () => {
  it("is present at the cap (7) and confirms 7→6 (D-008)", () => {
    setProgress({ tawaf: 7 });
    renderCounter();
    fireEvent.click(decrementButton());
    expect(useProgressStore.getState().tawaf).toBe(7);
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("จะลดจาก 7 เป็น 6");
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(useProgressStore.getState().tawaf).toBe(6);
  });

  it("cancel at 7 leaves the count at 7", () => {
    setProgress({ tawaf: 7 });
    renderCounter();
    fireEvent.click(decrementButton());
    fireEvent.click(screen.getByRole("button", { name: "ยกเลิก" }));
    expect(useProgressStore.getState().tawaf).toBe(7);
  });

  it("is disabled at 0", () => {
    renderCounter();
    const minus = screen.getByRole("button", { name: "ไม่สามารถลดต่ำกว่า 0 ได้" });
    expect(minus).toBeDisabled();
  });

  it("decrements 3→2 immediately and shows counter.minus.info on first use", () => {
    setProgress({ tawaf: 3 });
    renderCounter();
    fireEvent.click(decrementButton());
    expect(useProgressStore.getState().tawaf).toBe(2);
    expect(screen.getByText("ใช้เมื่อแตะเกินโดยไม่ตั้งใจ")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("confirms 1→0 and changes nothing until confirmed", () => {
    setProgress({ tawaf: 1 });
    renderCounter();
    fireEvent.click(decrementButton());
    expect(useProgressStore.getState().tawaf).toBe(1);
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("ลดจำนวนลง?");
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(useProgressStore.getState().tawaf).toBe(0);
  });

  it("cancel leaves the count unchanged", () => {
    setProgress({ tawaf: 1 });
    renderCounter();
    fireEvent.click(decrementButton());
    fireEvent.click(screen.getByRole("button", { name: "ยกเลิก" }));
    expect(useProgressStore.getState().tawaf).toBe(1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

describe("display total (B-016; DESIGN S-4/S-5; US-3 AC1)", () => {
  const visible = (container: HTMLElement) => (container.textContent ?? "").replace(/\s+/g, " ");

  it("renders the full Thai string 'รอบที่ 3 / 7' with LTR digits", () => {
    setProgress({ tawaf: 3 });
    const { container } = renderCounter("th");
    expect(visible(container)).toMatch(/รอบที่\s*3\s*\/\s*7/);
    const [value, total] = Array.from(container.querySelectorAll("bdi[dir='ltr']"));
    expect(value).toHaveTextContent("3");
    expect(total).toHaveTextContent("/ 7");
  });

  it("renders the full Arabic string 'الشوط 3 من 7' with LTR digits", () => {
    setProgress({ tawaf: 3 });
    const { container } = renderCounter("ar");
    expect(visible(container)).toMatch(/الشوط\s*3\s*من\s*7/);
    const [value, total] = Array.from(container.querySelectorAll("bdi[dir='ltr']"));
    expect(value).toHaveTextContent("3");
    expect(total).toHaveTextContent("من 7");
  });

  it("renders the sa'i total too (S-5)", () => {
    setProgress({ sai: 2 });
    const { container } = renderCounter("th");
    fireEvent.click(screen.getByRole("tab", { name: "สะแอ 2" }));
    expect(visible(container)).toMatch(/เที่ยวที่\s*2\s*\/\s*7/);
  });
});

describe("reset (US-3 AC 11)", () => {
  it("resets only the active counter after confirmation", () => {
    setProgress({ tawaf: 4, sai: 3 });
    renderCounter();
    fireEvent.click(screen.getByRole("button", { name: "รีเซ็ตตัวนับฏอวาฟ" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("รีเซ็ตตัวนับฏอวาฟ?");
    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(useProgressStore.getState().tawaf).toBe(0);
    expect(useProgressStore.getState().sai).toBe(3);
  });

  it("uses the sa'i-specific title and body (B-008/B-010)", () => {
    setProgress({ tawaf: 2, sai: 3 });
    renderCounter();
    fireEvent.click(screen.getByRole("tab", { name: "สะแอ 3" }));
    fireEvent.click(screen.getByRole("button", { name: "รีเซ็ตตัวนับ" }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("รีเซ็ตตัวนับสะแอ?");
    expect(dialog).toHaveTextContent("ฏอวาฟและขั้นตอนที่ทำแล้วจะไม่เปลี่ยน");
    fireEvent.click(within(dialog).getByRole("button", { name: "ยืนยัน" }));
    expect(useProgressStore.getState().sai).toBe(0);
    expect(useProgressStore.getState().tawaf).toBe(2);
  });
});

describe("tab switching (US-3 AC 10, 12)", () => {
  it("never increments and keeps both values", () => {
    setProgress({ tawaf: 5, sai: 2 });
    renderCounter();
    fireEvent.click(screen.getByRole("tab", { name: "สะแอ 2" }));
    expect(useProgressStore.getState().tawaf).toBe(5);
    expect(useProgressStore.getState().sai).toBe(2);
    expect(screen.getByText("เที่ยวที่")).toBeInTheDocument();
    expect(replaceMock).toHaveBeenCalledWith("/counter/?mode=sai");
  });
});

describe("error state (DESIGN S-4)", () => {
  it("shows counter.error with retry when the counter action throws", () => {
    vi.spyOn(useProgressStore.getState(), "increment").mockImplementation(() => {
      throw new Error("boom");
    });
    renderCounter();
    fireEvent.click(incrementButton());
    expect(screen.getByText(/ตัวนับมีปัญหา/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ลองอีกครั้ง" })).toBeInTheDocument();
  });
});

describe("storage failure (US-3 edge case; WC-2)", () => {
  it("keeps counting and shows the not-saved chip", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    renderCounter();
    fireEvent.click(incrementButton());
    expect(useProgressStore.getState().tawaf).toBe(1);
    expect(screen.getByText("ยังไม่บันทึก")).toBeInTheDocument();
  });
});
