/**
 * Du'a & Mustajab bookmarking tests (`ub.bookmarks.v1`).
 * Covers store persistence, library bookmarking + saved filter + empty states,
 * detail AppBar bookmarking, step guide / place detail integration, and Mustajab page bookmarks.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { DuaLibrary } from "@/components/dua/DuaLibrary";
import { DuaDetailClient } from "@/components/dua/DuaDetailClient";
import { MustajabBook } from "@/components/dua/MustajabBook";
import { StepCard } from "@/components/guide/StepCard";
import { PlaceDetail } from "@/components/places/PlaceDetail";
import { BOOKMARKS_STORAGE_KEY, useBookmarksStore } from "@/stores/bookmarks";
import { getStep } from "@/lib/data";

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

const renderWithProviders = (ui: React.ReactNode, lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <AudioProvider>{ui}</AudioProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useBookmarksStore.setState({ duaIds: [], mustajabPages: [], hydrated: true });
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn(() => Promise.resolve()),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: vi.fn() });
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: vi.fn() });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
});

describe("useBookmarksStore persistence", () => {
  it("toggles du'a IDs and persists them to ub.bookmarks.v1", async () => {
    useBookmarksStore.getState().toggleDua("dua-talbiyah");
    useBookmarksStore.getState().toggleDua("dua-zamzam");
    expect(useBookmarksStore.getState().duaIds).toEqual(["dua-talbiyah", "dua-zamzam"]);

    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).state.duaIds).toEqual(["dua-talbiyah", "dua-zamzam"]);

    // Unbookmarking removes only the targeted du'a.
    useBookmarksStore.getState().toggleDua("dua-talbiyah");
    expect(useBookmarksStore.getState().duaIds).toEqual(["dua-zamzam"]);
    const savedSnapshot = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY)!;

    // Simulate cold reload: fresh memory state + persisted storage snapshot -> rehydrate().
    useBookmarksStore.setState({ duaIds: [], mustajabPages: [], hydrated: false });
    window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, savedSnapshot);
    await useBookmarksStore.persist.rehydrate();
    expect(useBookmarksStore.getState().hydrated).toBe(true);
    expect(useBookmarksStore.getState().duaIds).toEqual(["dua-zamzam"]);
  });
});

describe("Du'a Library bookmarking & saved filter", () => {
  it("shows empty saved state when no du'a is bookmarked and returns to all du'as", async () => {
    renderWithProviders(<DuaLibrary />);
    await screen.findAllByTestId("dua-card");

    const filterBtn = screen.getByTestId("dua-bookmarks-filter");
    expect(filterBtn).toHaveAttribute("aria-pressed", "false");
    expect(filterBtn).toHaveTextContent("ที่บันทึกไว้");

    fireEvent.click(filterBtn);
    expect(filterBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("ยังไม่มีดุอาอ์ที่บันทึกไว้")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ดูดุอาอ์ทั้งหมด" }));
    expect(filterBtn).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByTestId("dua-card").length).toBeGreaterThan(5);
  });

  it("bookmarks a du'a card, updates the count pill, and filters to saved items without duplicates", async () => {
    renderWithProviders(<DuaLibrary />);
    await screen.findAllByTestId("dua-card");

    // `dua-black-stone` belongs to two situations (`tawaf` and `black-stone`).
    const blackStoneCards = screen
      .getAllByTestId("dua-card")
      .filter((card) => card.getAttribute("data-dua") === "dua-black-stone");
    expect(blackStoneCards.length).toBeGreaterThanOrEqual(2);

    const bookmarkBtn = within(blackStoneCards[0]).getByTestId("dua-bookmark");
    expect(bookmarkBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(bookmarkBtn);

    expect(useBookmarksStore.getState().duaIds).toEqual(["dua-black-stone"]);
    const filterBtn = screen.getByTestId("dua-bookmarks-filter");
    expect(filterBtn).toHaveTextContent("ที่บันทึกไว้ (1)");

    // Filter to saved only: multi-situation du'a renders once, not duplicated per group.
    fireEvent.click(filterBtn);
    const savedCards = screen.getAllByTestId("dua-card");
    expect(savedCards).toHaveLength(1);
    expect(savedCards[0]).toHaveAttribute("data-dua", "dua-black-stone");
    expect(screen.getByTestId("dua-result-count")).toHaveTextContent("พบ 1 รายการ");
  });

  it("combines saved filter with search and recovers cleanly when search matches zero saved items", async () => {
    useBookmarksStore.setState({ duaIds: ["dua-talbiyah", "dua-zamzam"], mustajabPages: [], hydrated: true });
    renderWithProviders(<DuaLibrary />);
    await screen.findAllByTestId("dua-card");

    fireEvent.click(screen.getByTestId("dua-bookmarks-filter"));
    expect(screen.getAllByTestId("dua-card")).toHaveLength(2);

    fireEvent.change(screen.getByTestId("dua-search"), { target: { value: "ซัมซัม" } });
    await waitFor(() => expect(screen.getAllByTestId("dua-card")).toHaveLength(1));
    expect(screen.getByTestId("dua-card")).toHaveAttribute("data-dua", "dua-zamzam");

    fireEvent.change(screen.getByTestId("dua-search"), { target: { value: "หินดำ" } });
    await screen.findByText("ไม่พบดุอาอ์ที่บันทึกไว้ตามตัวกรองนี้");

    fireEvent.click(screen.getByRole("button", { name: "ดูที่บันทึกไว้ทั้งหมด" }));
    await waitFor(() => expect(screen.getAllByTestId("dua-card")).toHaveLength(2));
  });
});

describe("Bookmarking across Detail, Guide, Places, and Mustajab reader", () => {
  it("toggles bookmark from Du'a Detail AppBar in Thai and Arabic", () => {
    const { unmount } = renderWithProviders(<DuaDetailClient id="dua-talbiyah" fromStep={null} />, "th");
    const btn = screen.getByTestId("dua-bookmark");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).toHaveAttribute("aria-label", expect.stringContaining("บันทึกดุอาอ์"));

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveAttribute("aria-label", expect.stringContaining("ยกเลิกบันทึกดุอาอ์"));
    expect(useBookmarksStore.getState().duaIds).toContain("dua-talbiyah");
    unmount();

    renderWithProviders(<DuaDetailClient id="dua-talbiyah" fromStep={null} />, "ar");
    const arBtn = screen.getByTestId("dua-bookmark");
    expect(arBtn).toHaveAttribute("aria-pressed", "true");
    expect(arBtn).toHaveAttribute("aria-label", expect.stringContaining("إزالة حفظ الدعاء"));
  });

  it("toggles bookmark from StepCard and PlaceDetail and shares state", () => {
    const { unmount } = renderWithProviders(
      <StepCard step={getStep(3)!} done={false} onToggleDone={() => {}} />,
    );
    const stepBookmark = screen.getByTestId("dua-bookmark");
    fireEvent.click(stepBookmark);
    expect(useBookmarksStore.getState().duaIds).toContain("dua-talbiyah");
    unmount();

    renderWithProviders(<PlaceDetail id="place-black-stone" />);
    const placeBookmark = screen.getByTestId("dua-bookmark");
    fireEvent.click(placeBookmark);
    expect(useBookmarksStore.getState().duaIds).toEqual(["dua-talbiyah", "dua-black-stone"]);
  });

  it("bookmarks a page in the Mustajab book reader and filters saved pages", () => {
    renderWithProviders(<MustajabBook />);

    // Open the first listed page in the reader.
    const listButtons = screen.getAllByRole("button");
    const firstPageRow = listButtons.find((button) => button.textContent?.includes("19"));
    expect(firstPageRow).toBeDefined();
    fireEvent.click(firstPageRow!);

    const pageBookmark = screen.getByTestId("mustajab-page-bookmark");
    expect(pageBookmark).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(pageBookmark);
    expect(pageBookmark).toHaveAttribute("aria-pressed", "true");
    expect(useBookmarksStore.getState().mustajabPages).toContain(19);

    // Close the page reader and filter to saved pages.
    fireEvent.click(screen.getByRole("button", { name: "ปิดหน้าอ่าน" }));
    const savedFilter = screen.getByTestId("mustajab-bookmarks-filter");
    expect(savedFilter).toHaveTextContent("ที่บันทึกไว้ (1)");
    fireEvent.click(savedFilter);
    expect(screen.getByText("1 หน้า")).toBeInTheDocument();
  });
});
