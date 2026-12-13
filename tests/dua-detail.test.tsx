/**
 * T-024 Du'a detail S-6b (SPEC US-4 AC 2, 6, 8 + edge cases; DESIGN rev8).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { DuaDetailClient } from "@/components/dua/DuaDetailClient";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

const renderDetail = (lang: "th" | "en" | "ar", fromStep: number | null = null) =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <AudioProvider>
        <DuaDetailClient id="dua-talbiyah" fromStep={fromStep} />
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

describe("S-6b Du'a detail", () => {
  it("renders the Arabic block, the Thai reading and the Thai meaning, with no tab control", () => {
    renderDetail("th");
    const arabic = screen.getByTestId("arabic-text");
    expect(arabic).toHaveAttribute("dir", "rtl");
    expect(arabic).toHaveAttribute("lang", "ar");
    expect(arabic.textContent).toMatch(/[؀-ۿ]/);

    // The Thai reading is a pronunciation aid under the Arabic; the meaning is always visible —
    // there is no segment control left to hide anything behind.
    expect(screen.getByTestId("dua-transliteration")).toHaveTextContent(/^ลับไบกั้ลลาฮุมมะ ลับไบก/);
    expect(screen.getByText("คำอ่าน")).toBeInTheDocument();
    expect(screen.queryByText("ถอดเสียง")).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.getByTestId("dua-meaning")).toHaveTextContent(/ข้าพเจ้าขอตอบรับคำเรียกของพระองค์/);
  });

  it("reads guide.dua.backToStep when ?from=step:N is present", () => {
    renderDetail("th", 5);
    expect(screen.getByRole("button", { name: "กลับไปขั้นตอนที่ 5" })).toBeInTheDocument();
  });

  it("falls back to Thai with sys.content.pending when EN content is missing", () => {
    renderDetail("en");
    expect(screen.getByText(/Showing Thai — English translation pending/)).toBeInTheDocument();
    // Thai meaning still visible, never blank.
    expect(screen.getByText(/ข้าพเจ้าขอตอบรับคำเรียกของพระองค์/)).toBeInTheDocument();
  });

  it("never hides the Arabic in AR UI and labels the meaning in Arabic", () => {
    renderDetail("ar");
    expect(screen.getByTestId("arabic-text").textContent).toMatch(/[؀-ۿ]/);
    expect(screen.queryByText("النقل الحرفي")).toBeNull();
    // The reading aid is Thai in every UI language and carries the Arabic label.
    expect(screen.getByText("النقل الصوتي")).toBeInTheDocument();
    expect(screen.getByTestId("dua-transliteration")).toHaveTextContent(/^ลับไบกั้ลลาฮุมมะ/);
    expect(screen.getByTestId("dua-meaning")).toHaveTextContent("المعنى");
  });

  it("shows the source caption and no audio surface at all (D-012), with no play control or duration", () => {
    renderDetail("th");
    expect(screen.getByText(/แหล่งอ้างอิง:/)).toBeInTheDocument();
    // D-012: the repeated per-record gap sentence is gone from the detail page.
    expect(screen.queryByTestId("audio-gap")).toBeNull();
    expect(screen.queryByText(/เวอร์ชันนี้ยังไม่มีเสียงอ่าน/)).toBeNull();
    expect(screen.queryByTestId("audio-button")).toBeNull();
    expect(screen.queryByText(/^\d+:\d{2}$/)).toBeNull();
    expect(screen.queryByText(/เสียงยังใช้ไม่ได้/)).toBeNull();
  });
});
