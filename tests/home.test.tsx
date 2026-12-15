/**
 * S-1 Home (T-010; SPEC US-1 AC 1–8; WC-1).
 * Asserts routing, progress sentences, the no-progress copy, completion ribbon, hydration
 * behaviour and the language switch contract — not pixel output.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { OfflineProvider } from "@/components/system/OfflineProvider";
import { useProgressStore } from "@/stores/progress";
import { usePrefsStore } from "@/stores/prefs";
import { usePrepStore } from "@/stores/prep";
import HomePage from "@/app/(tabs)/page";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

/**
 * Text of a node with the C-25 term trigger's hidden definition removed, so a sentence can still be
 * asserted as copy now that T-044 wraps each religious term in a button + `sr-only` explanation.
 */
const normalize = (text: string | null | undefined): string => (text ?? "").replace(/\s+/g, " ").trim();
const sentence = (li: HTMLElement): string => {
  const clone = li.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".sr-only").forEach((node) => node.remove());
  return normalize(clone.textContent);
};

const renderHome = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <OfflineProvider>
      <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
        <HomePage />
      </I18nProvider>
    </OfflineProvider>,
  );

const setProgress = (patch: Partial<{ tawaf: number; sai: number; stepsDone: string[]; hydrated: boolean }>) => {
  useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: true, hydratedAt: 1, ...patch });
};

beforeEach(() => {
  setProgress({});
  usePrefsStore.setState({ lang: "th", theme: "system", hydrated: true });
  usePrepStore.setState({ status: "none", doneAt: null, missing: { dua: 0, places: 0, routes: 0, lessons: 0, audio: 0 } });
  window.sessionStorage.clear();
});

describe("S-1 Home routing (US-1 AC 1, 6; WC-1)", () => {
  it("renders four primary cards and a two-card secondary row", () => {
    renderHome();
    expect(screen.getByRole("link", { name: /เริ่มต้นอุมเราะห์/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ตัวนับรอบ/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^ดุอาอ์/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^ถาม-ตอบ/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /บทเรียนสั้น/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /สถานที่สำคัญ/ })).toBeInTheDocument();
  });

  it("links personal notes from home in one tap", () => {
    renderHome();
    expect(screen.getByRole("link", { name: /โน้ตส่วนตัว/ })).toHaveAttribute("href", "/notes/");
  });

  it("routes Counter in one tap with no interstitial (WC-1)", () => {
    renderHome();
    expect(screen.getByRole("link", { name: /ตัวนับรอบ/ })).toHaveAttribute("href", "/counter/");
  });

  it("starts the guide at the next incomplete step", () => {
    setProgress({ stepsDone: ["step-1", "step-2"] });
    renderHome();
    expect(screen.getByRole("link", { name: /เริ่มต้นอุมเราะห์/ })).toHaveAttribute("href", "/guide/?step=3");
    expect(screen.getByText("ต่อจากขั้นตอนที่ 3")).toBeInTheDocument();
  });

  it("uses step 1 when nothing is done", () => {
    renderHome();
    expect(screen.getByRole("link", { name: /เริ่มต้นอุมเราะห์/ })).toHaveAttribute("href", "/guide/?step=1");
  });
});

describe("S-1 progress summary (US-1 AC 3–5)", () => {
  it("shows the friendly start copy and no tawaf sentence with no progress", () => {
    renderHome();
    expect(screen.getByText("ยังไม่ได้เริ่ม — มาเริ่มด้วยกันเลย")).toBeInTheDocument();
    expect(screen.queryByText(/คุณทำฏอวาฟไปแล้ว/)).toBeNull();
  });

  it("reads the tawaf count in the AC wording", () => {
    setProgress({ tawaf: 3 });
    renderHome();
    // C-25 wraps the term in a button, so the sentence is no longer one text node.
    expect(
      screen.getByText((_, node) => node?.tagName === "LI" && sentence(node as HTMLElement) === "คุณทำฏอวาฟไปแล้ว 3/7 รอบ"),
    ).toBeInTheDocument();
  });

  it("switches to the done sentence plus the next step at 7/7", () => {
    setProgress({ tawaf: 7 });
    renderHome();
    expect(
      screen.getByText((_, node) => node?.tagName === "LI" && sentence(node as HTMLElement).startsWith("ฏอวาฟเสร็จแล้ว")),
    ).toBeInTheDocument();
    expect(screen.getByText((_, node) => node?.tagName === "LI" && sentence(node as HTMLElement).includes("ต่อไป:"))).toBeInTheDocument();
  });

  it("celebrates completion once and points at step 8", () => {
    setProgress({ tawaf: 7, sai: 7 });
    renderHome();
    expect(screen.getByText("อุมเราะห์ของคุณเสร็จสมบูรณ์ — อัลฮัมดุลลิลลาห์")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ไปที่ขั้นตอนที่ 8" })).toHaveAttribute("href", "/guide/?step=8");
  });

  it("reaches 100% only when counters and all 8 steps are complete", () => {
    setProgress({
      tawaf: 7,
      sai: 7,
      stepsDone: ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "step-7", "step-8"],
    });
    renderHome();
    expect(screen.getByText("ครบแล้ว 100%")).toBeInTheDocument();
  });

  it("does not render progress sentences while the store hydrates", () => {
    setProgress({ hydrated: false, tawaf: 4 });
    renderHome();
    expect(screen.queryByText(/คุณทำฏอวาฟไปแล้ว/)).toBeNull();
    expect(screen.queryByText("ยังไม่ได้เริ่ม — มาเริ่มด้วยกันเลย")).toBeNull();
  });
});

describe("S-1 offline strip is a real action (B-029 closed by T-040/T-042)", () => {
  it("sends a not-ready pilgrim to the prepare walk, not the S-17 no-network page", () => {
    renderHome();
    const strip = screen.getByTestId("offline-strip");
    expect(strip.tagName).toBe("A");
    expect(strip).toHaveAttribute("href", "/more/offline/prepare/");
    expect(strip).toHaveTextContent("ยังไม่ได้เตรียม");
    // S-17 is the SW fallback, never a destination a tap can reach.
    expect(document.querySelector('a[href="/offline/"]')).toBeNull();
  });

  it("links a ready pack to the status route that re-probes the cache", () => {
    usePrepStore.setState({ status: "ready" });
    renderHome();
    const strip = screen.getByTestId("offline-strip");
    expect(strip.tagName).toBe("A");
    expect(strip).toHaveAttribute("href", "/more/offline/");
    expect(strip).toHaveTextContent("พร้อมใช้งานออฟไลน์ ✓");
  });
});

describe("S-1 language switch (US-1 AC 7; US-10)", () => {
  it("marks exactly one language pressed and switches the store", () => {
    renderHome();
    const group = screen.getByRole("group", { name: "เปลี่ยนภาษา" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);
    fireEvent.click(buttons[1]);
    expect(usePrefsStore.getState().lang).toBe("en");
    expect(screen.getByRole("status")).toHaveTextContent("Switched to English");
  });

  it("speaks English chrome when the provider is English", () => {
    render(
      <OfflineProvider>
        <I18nProvider lang="en" dir="ltr">
          <HomePage />
        </I18nProvider>
      </OfflineProvider>,
    );
    expect(screen.getByText("Assalamu alaikum 👋")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Counter/ })).toBeInTheDocument();
  });
});
