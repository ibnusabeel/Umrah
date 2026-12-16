/**
 * T-033 places S-12/S-13 (SPEC US-7 AC 1–5 + edge cases; DESIGN S-12/S-13).
 * Curated place cards, the data-driven du'a mapping, Rawdah's no-play detail, the C-9 unavailable fallback,
 * the labelled illustration fallback and scroll restoration.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import PlacesPage from "@/app/places/page";
import { PlaceDetail } from "@/components/places/PlaceDetail";
import {
  PLACES_SCROLL_KEY,
  markScrollRestore,
  useScrollRestore,
} from "@/components/places/useScrollRestore";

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
  hoisted.push.mockClear();
  hoisted.replace.mockClear();
  hoisted.back.mockClear();
  window.sessionStorage.clear();
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = ((callback: FrameRequestCallback) =>
      window.setTimeout(() => callback(0), 0)) as unknown as typeof window.requestAnimationFrame;
    window.cancelAnimationFrame = ((handle: number) =>
      window.clearTimeout(handle)) as unknown as typeof window.cancelAnimationFrame;
  }
});

describe("S-12 places list", () => {
  it("renders every curated place with Thai and Arabic names, a 2D illustration and Google Maps button", async () => {
    renderWithLang(<PlacesPage />);
    const cards = await screen.findAllByTestId("place-card");
    expect(cards).toHaveLength(10);
    expect(cards.map((card) => card.getAttribute("data-place"))).toEqual([
      "place-black-stone",
      "place-maqam",
      "place-safa",
      "place-marwa",
      "place-kaaba",
      "place-rukn-yamani",
      "place-zamzam",
      "place-masjid-haram",
      "place-rawdah",
      "place-baqi",
    ]);
    expect(cards[0]).toHaveTextContent("หินดำ");
    expect(cards[0]).toHaveTextContent("الحجر الأسود");
    expect(cards[1]).toHaveTextContent("มะกอมอิบรอฮีม");
    expect(cards[2]).toHaveTextContent("เศาะฟา");
    expect(cards[3]).toHaveTextContent("มัรวะฮ์");
    expect(cards[4]).toHaveTextContent("กะอ์บะฮ์");
    expect(cards[8]).toHaveTextContent("เราฎอฮ์");
    expect(cards[9]).toHaveTextContent("ญันนะตุลบะกีอ์");
    for (const card of cards) {
      expect(within(card).getByTestId("illustration-frame")).toBeInTheDocument();
      const src = decodeURIComponent(within(card).getByRole("img").getAttribute("src") ?? "");
      expect(src).toMatch(/\/illustrations\/places\/place-[a-z-]+\.svg/);
      expect(within(card).getByTestId("place-card-map")).toHaveTextContent("เปิดใน Google Maps");
    }
  });

  it("uses the Arabic deck names as the primary names in AR UI", async () => {
    renderWithLang(<PlacesPage />, "ar");
    const cards = await screen.findAllByTestId("place-card");
    expect(within(cards[0]).getByRole("heading", { name: "الحجر الأسود" })).toBeInTheDocument();
    expect(within(cards[3]).getByRole("heading", { name: "المروة" })).toBeInTheDocument();
    expect(within(cards[4]).getByRole("heading", { name: "الكعبة" })).toBeInTheDocument();
    expect(within(cards[9]).getByRole("heading", { name: "جنة البقيع" })).toBeInTheDocument();
  });

  it("restores the stored scroll offset only after the detail back intent", async () => {
    window.sessionStorage.setItem(PLACES_SCROLL_KEY, "420");
    markScrollRestore(PLACES_SCROLL_KEY);
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    function Harness() {
      useScrollRestore(PLACES_SCROLL_KEY);
      return <p>list</p>;
    }
    renderWithLang(<Harness />);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 420, behavior: "auto" }));

    Object.defineProperty(window, "scrollY", { configurable: true, value: 640 });
    fireEvent.scroll(window);
    expect(window.sessionStorage.getItem(PLACES_SCROLL_KEY)).toBe("640");
    scrollTo.mockRestore();
  });

  it("starts at the top on a fresh entry and does not replay a stale offset (B-025)", async () => {
    window.sessionStorage.setItem(PLACES_SCROLL_KEY, "420");
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    function Harness() {
      useScrollRestore(PLACES_SCROLL_KEY);
      return <p>list</p>;
    }
    renderWithLang(<Harness />);
    await new Promise((resolve) => window.setTimeout(resolve, 30));
    expect(scrollTo).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(PLACES_SCROLL_KEY)).toBeNull();
    scrollTo.mockRestore();
  });

  it("consumes the back intent so a later entry from Home restores nothing (B-025)", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    function Harness() {
      useScrollRestore(PLACES_SCROLL_KEY);
      return <p>list</p>;
    }

    window.sessionStorage.setItem(PLACES_SCROLL_KEY, "300");
    markScrollRestore(PLACES_SCROLL_KEY);
    const first = renderWithLang(<Harness />);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledTimes(1));
    first.unmount();

    scrollTo.mockClear();
    renderWithLang(<Harness />);
    await new Promise((resolve) => window.setTimeout(resolve, 30));
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });
});

describe("S-13 place detail", () => {
  it("Black Stone shows what to do and the inline du'a block with no audio surface (D-012)", () => {
    renderWithLang(<PlaceDetail id="place-black-stone" />);
    expect(screen.getByText("ทำอะไรที่นี่")).toBeInTheDocument();
    expect(screen.getByTestId("place-dua")).toHaveTextContent("ดุอาที่หินดำ");
    expect(screen.getByTestId("arabic-text")).toHaveTextContent("بِسْمِ");
    expect(screen.queryByTestId("audio-gap")).not.toBeInTheDocument();
    expect(screen.queryByText(/เวอร์ชันนี้ยังไม่มีเสียงอ่าน/)).not.toBeInTheDocument();
    expect(screen.queryByTestId("audio-button")).not.toBeInTheDocument();
    expect(screen.queryByText(/เสียงยังใช้ไม่ได้/)).not.toBeInTheDocument();
  });

  it("Maqam and Safa resolve their own du'as", () => {
    const { unmount } = renderWithLang(<PlaceDetail id="place-maqam" />);
    expect(screen.getByTestId("place-dua")).toHaveTextContent("ดุอาที่มะกอมอิบรอฮีม");
    unmount();
    renderWithLang(<PlaceDetail id="place-safa" />);
    expect(screen.getByTestId("place-dua")).toHaveTextContent("ดุอาเมื่อขึ้นเศาะฟา");
  });

  it("Marwa maps to dua-sai and is labelled ดุอาขณะสะแอ", () => {
    renderWithLang(<PlaceDetail id="place-marwa" />);
    expect(screen.getByTestId("place-dua")).toHaveTextContent("ดุอาขณะสะแอ");
  });

  it("Rawdah shows guidance and a Q&A link with no audio surface at all", () => {
    renderWithLang(<PlaceDetail id="place-rawdah" />);
    expect(screen.getByTestId("place-no-dua")).toHaveTextContent("ไม่มีดุอาเฉพาะสำหรับที่นี่");
    expect(screen.queryByTestId("place-dua")).not.toBeInTheDocument();
    expect(screen.queryByTestId("audio-gap")).not.toBeInTheDocument();
    expect(screen.queryByTestId("audio-button")).not.toBeInTheDocument();
    const link = screen.getByRole("link", { name: "คำถามที่พบบ่อยเกี่ยวกับที่นี่ ›" });
    expect(link).toHaveAttribute("href", "/qa/?cat=cat-crowd");
  });

  it("the back control arms scroll restoration for this return only (B-025)", () => {
    renderWithLang(<PlaceDetail id="place-safa" />);
    expect(window.sessionStorage.getItem(`${PLACES_SCROLL_KEY}.restore`)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "ย้อนกลับ" }));
    expect(window.sessionStorage.getItem(`${PLACES_SCROLL_KEY}.restore`)).toBe("1");
    expect(hoisted.push).toHaveBeenCalledWith("/places/");
  });

  it("renders the 2D illustration and falls back to the labelled placeholder on image error", () => {
    renderWithLang(<PlaceDetail id="place-safa" />);
    expect(screen.getByTestId("illustration-frame")).toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(decodeURIComponent(img.getAttribute("src") ?? "")).toContain("/illustrations/places/place-safa.svg");
    fireEvent.error(img);
    expect(screen.getByTestId("illustration-fallback")).toHaveTextContent("ภาพสถานที่");
  });

  it("opens Google Maps in a new tab from both card and detail buttons", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const list = renderWithLang(<PlacesPage />);
    const cards = await screen.findAllByTestId("place-card");
    fireEvent.click(within(cards[0]).getByTestId("place-card-map"));
    expect(openSpy).toHaveBeenCalledWith(
      "https://www.google.com/maps/search/?api=1&query=21.422478,39.826256",
      "_blank",
      "noopener,noreferrer",
    );
    list.unmount();

    openSpy.mockClear();
    renderWithLang(<PlaceDetail id="place-safa" />);
    fireEvent.click(screen.getByTestId("place-map-button"));
    expect(openSpy).toHaveBeenCalledWith(
      "https://www.google.com/maps/search/?api=1&query=21.421944,39.827306",
      "_blank",
      "noopener,noreferrer",
    );
    openSpy.mockRestore();
  });
});
