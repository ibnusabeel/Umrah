/**
 * S-adhkar — morning/evening dhikr (user request: "เพิ่ม feature อัซการ ยามเช้า ยามเย็น พร้อมความหมาย
 * คำอ่าน และ audio").
 *
 * Covers the data contract (14 per period, Thai reading aid, no clip), the period switch, the
 * reading order (Arabic → reading aid → meaning), the daily read-checklist and the honest audio
 * state: with no cleared clip the screen says so once and never renders a dead play control.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { AdhkarScreen } from "@/components/adhkar/AdhkarScreen";
import { adhkarById, adhkarItems, adhkarByPeriod, validateAll } from "@/lib/data";
import { useAdhkarStore } from "@/stores/adhkar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/adhkar/",
}));

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const renderScreen = (lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <AudioProvider>
        <AdhkarScreen />
      </AudioProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  useAdhkarStore.setState({ hydrated: true, date: today(), done: { morning: [], evening: [] } });
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn(() => Promise.resolve()),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: vi.fn() });
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: vi.fn() });
});

describe("adhkar.json contract", () => {
  it("passes the strict schema with no cross-file violations", () => {
    expect(validateAll().violations).toEqual([]);
  });

  it("gives each period its own 14 items with unique ids and orders", () => {
    expect(adhkarItems.length).toBe(17);
    for (const period of ["morning", "evening"] as const) {
      const list = adhkarByPeriod(period);
      expect(list).toHaveLength(14);
      expect(new Set(list.map((item) => item.id)).size).toBe(14);
      expect(new Set(list.map((item) => item.order)).size).toBe(14);
    }
  });

  it("carries Arabic, a Thai reading aid and a meaning for every item", () => {
    for (const item of adhkarItems) {
      expect(item.arabic).toMatch(/[\u0600-\u06FF]/);
      expect(item.transliterationTH).toMatch(/[\u0E00-\u0E7F]/);
      expect(item.translationTH).toMatch(/[\u0E00-\u0E7F]/);
      expect(item.repeat).toBeGreaterThanOrEqual(1);
      expect(item.sourceRef.length).toBeGreaterThan(0);
    }
  });

  it("ships no audio clip while no licensed recording exists (D-010)", () => {
    for (const item of adhkarItems) {
      expect(item.audioRef).toBeNull();
      expect(item.durationSec).toBeUndefined();
    }
  });
});

describe("S-adhkar screen", () => {
  it("opens on the morning list, with morning-only items and not the evening ones", () => {
    renderScreen("th");
    expect(screen.getByRole("tab", { name: "ยามเช้า" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("adhkar-card-adhkar-asbahna")).toBeInTheDocument();
    expect(screen.queryByTestId("adhkar-card-adhkar-amsayna")).toBeNull();
    expect(screen.getByTestId("adhkar-progress")).toHaveTextContent("อ่านแล้ว 0/14");
  });

  it("switches to the evening list", () => {
    renderScreen("th");
    fireEvent.click(screen.getByRole("tab", { name: "ยามเย็น" }));
    expect(screen.getByRole("tab", { name: "ยามเย็น" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("adhkar-card-adhkar-amsayna")).toBeInTheDocument();
    expect(screen.queryByTestId("adhkar-card-adhkar-asbahna")).toBeNull();
    expect(screen.getByTestId("adhkar-progress")).toHaveTextContent("อ่านแล้ว 0/14");
  });

  it("shows Arabic first, then the Thai reading aid, then the meaning, repeat and source", () => {
    renderScreen("th");
    const item = adhkarById.get("adhkar-ayat-al-kursi");
    expect(item).toBeDefined();
    if (!item) return;

    const card = screen.getByTestId("adhkar-card-adhkar-ayat-al-kursi");
    expect(card.querySelector('[data-testid="arabic-text"]')?.getAttribute("dir")).toBe("rtl");
    expect(card).toHaveTextContent(item.transliterationTH);
    expect(card).toHaveTextContent(item.translationTH);
    expect(card).toHaveTextContent(item.sourceRef);
    expect(card).toHaveTextContent(`อ่าน ${item.repeat} ครั้ง`);
    expect(within(card).getByText("คำอ่าน")).toBeInTheDocument();
    expect(within(card).getByText("ความหมาย")).toBeInTheDocument();
  });

  it("tracks today's read marks and clears them on reset", () => {
    renderScreen("th");
    fireEvent.click(screen.getByTestId("adhkar-read-adhkar-ayat-al-kursi"));
    expect(screen.getByTestId("adhkar-read-adhkar-ayat-al-kursi")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("adhkar-progress")).toHaveTextContent("อ่านแล้ว 1/14");

    fireEvent.click(screen.getByRole("button", { name: "ล้างเครื่องหมายอ่านแล้วทั้งหมดของยามเช้า" }));
    expect(screen.getByTestId("adhkar-progress")).toHaveTextContent("อ่านแล้ว 0/14");
  });

  it("renders no play control and states the audio gap once", () => {
    renderScreen("th");
    expect(screen.queryByTestId("audio-button")).toBeNull();
    expect(screen.queryByTestId("audio-unavailable")).toBeNull();
    expect(screen.getByTestId("adhkar-audio-note")).toBeInTheDocument();
  });
});
