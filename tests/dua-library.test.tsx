/**
 * T-023 Du'a library S-6 (SPEC US-4 AC 1, 4, 5, 8; DESIGN rev8).
 * Grouping/counts, debounced search + <mark>, empty states and AR chrome.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { AudioButton } from "@/components/content/AudioButton";
import { AudioGapNote } from "@/components/content/AudioGapNote";
import { DuaCard } from "@/components/dua/DuaCard";
import { DuaLibrary } from "@/components/dua/DuaLibrary";
import type { Dua } from "@/lib/schemas";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const renderLibrary = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <AudioProvider>
        <DuaLibrary />
      </AudioProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn(() => Promise.resolve()),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: vi.fn() });
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: vi.fn() });
});

describe("S-6 Du'a library", () => {
  it("groups by situation with counts by default", async () => {
    renderLibrary();
    await screen.findAllByTestId("dua-card");
    // 2026-10-21: groups are derived from data/duas.json (the library grew), so assert the
    // grouping is non-empty and the known C-2 counts still hold rather than a frozen total.
    expect(screen.getAllByTestId("dua-group").length).toBeGreaterThanOrEqual(10);
    expect(screen.getByRole("heading", { name: /^ฏอวาฟ \(4\)/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^สะแอ \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^ขออภัยโทษ \(\d+\)/ })).toBeInTheDocument();
  });

  it("searches Thai, marks the hit and announces the count", async () => {
    const { container } = renderLibrary();
    await screen.findAllByTestId("dua-card");
    fireEvent.change(screen.getByTestId("dua-search"), { target: { value: "ซัมซัม" } });
    // Two records now mention Zamzam (the tawaf du'a and the mustajab one).
    await waitFor(() => expect(screen.getAllByTestId("dua-card")).toHaveLength(2));
    expect(screen.getByText("พบ 2 รายการ")).toBeInTheDocument();
    expect(container.querySelector("mark")?.textContent).toBe("ซัมซัม");
  });

  it("searches English case-insensitively", async () => {
    renderLibrary();
    await screen.findAllByTestId("dua-card");
    fireEvent.change(screen.getByTestId("dua-search"), { target: { value: "  ZAMZAM " } });
    await waitFor(() => expect(screen.getAllByTestId("dua-card")).toHaveLength(2));
  });

  it("names the query in the no-match empty state and clears it", async () => {
    renderLibrary();
    await screen.findAllByTestId("dua-card");
    fireEvent.change(screen.getByTestId("dua-search"), { target: { value: "zzzzz" } });
    await screen.findByText("ไม่พบดุอาอ์สำหรับ “zzzzz”");
    fireEvent.click(screen.getAllByRole("button", { name: "ล้างคำค้นหา" })[0]);
    await waitFor(() => expect(screen.getAllByTestId("dua-card").length).toBeGreaterThan(1));
  });

  it("filters by situation chip", async () => {
    renderLibrary();
    await screen.findAllByTestId("dua-card");
    fireEvent.click(screen.getByRole("button", { name: "ซัมซัม" }));
    // The zamzam situation now carries two records (core du'a + mustajab).
    await waitFor(() => expect(screen.getAllByTestId("dua-card")).toHaveLength(2));
    expect(screen.getByRole("button", { name: "ซัมซัม" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("พบ 2 รายการ")).toBeInTheDocument();
  });

  it("keeps Arabic visible and states the limitation once in AR UI (D-010, D-012)", async () => {
    renderLibrary("ar");
    await screen.findAllByTestId("dua-card");
    const arabic = screen.getAllByTestId("arabic-text")[0];
    expect(arabic).toHaveAttribute("dir", "rtl");
    expect(arabic.textContent).toMatch(/[؀-ۿ]/);
    // D-012: the per-card gap is gone; the screen-level C-31 notice is the single statement.
    expect(screen.queryByTestId("audio-gap")).toBeNull();
    expect(screen.getByTestId("audio-limitation")).toHaveTextContent("لا يتضمّن هذا الإصدار تسجيلات صوتية");
    expect(screen.queryByRole("button", { name: "الصوت غير جاهز" })).toBeNull();
    expect(screen.queryByTestId("dua-quick-play")).toBeNull();
    expect(screen.getByRole("heading", { name: /زمزم/ })).toBeInTheDocument();
  });
});

describe("C-30 audio gap binding (B-027, SPEC §C-5; D-012)", () => {
  const FIXTURE: Dua = {
    id: "dua-fixture",
    situations: ["tawaf"],
    titleTH: "ดุอาทดสอบ",
    arabic: "بِسْمِ اللَّهِ",
    translationTH: "ด้วยพระนามของอัลลอฮ์",
    audioRef: null,
    sourceRef: "test fixture",
  };

  const withProvider = (node: React.ReactNode) =>
    render(
      <I18nProvider lang="th" dir="ltr">
        {node}
      </I18nProvider>,
    );

  it("renders the gap only when audioRef is null", () => {
    const { rerender } = withProvider(<AudioGapNote variant="record" audioRef={null} />);
    expect(screen.getByTestId("audio-gap")).toBeInTheDocument();

    rerender(
      <I18nProvider lang="th" dir="ltr">
        <AudioGapNote variant="record" audioRef="dua-fixture" />
      </I18nProvider>,
    );
    expect(screen.queryByTestId("audio-gap")).toBeNull();
  });

  it("does not mount the card gap at all, so the link name stays clean", () => {
    // B-027 kept the gap outside the link; D-012 removed it from the card entirely.
    withProvider(<DuaCard dua={FIXTURE} />);
    expect(screen.queryByTestId("audio-gap")).toBeNull();
    const link = screen.getByRole("link");
    expect(link).not.toHaveTextContent("เวอร์ชันนี้ยังไม่มีเสียงอ่าน");
  });

  it("omits the gap for a record with a clip; the v1.1 control renders for that clip", () => {
    const withClip: Dua = { ...FIXTURE, audioRef: "dua-fixture", durationSec: 12 };
    withProvider(<DuaCard dua={withClip} />);
    expect(screen.queryByTestId("audio-gap")).toBeNull();

    // v1.1 tripwire: the same non-null clip is what fills the slot with the C-9 control.
    withProvider(<AudioButton src="/audio/dua-fixture.mp3" state="idle" onPlay={() => {}} onPause={() => {}} />);
    expect(screen.getByTestId("audio-button")).toBeInTheDocument();
    expect(screen.queryByTestId("audio-gap")).toBeNull();
  });
});
