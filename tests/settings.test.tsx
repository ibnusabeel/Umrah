/**
 * S-19 More / Settings (T-013; US-10 persistence, C-3 disclaimer reachable).
 * Asserts language/theme persistence paths, disclaimer route, version and reset-all isolation.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { OfflineProvider } from "@/components/system/OfflineProvider";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { usePrefsStore } from "@/stores/prefs";
import { useProgressStore } from "@/stores/progress";
import { usePrepStore } from "@/stores/prep";

// S-19 now renders C-2 AppBar, whose back control reads `useRouter()`. Same stub every other
// screen test uses (conditions, counter, guide, dua-library, lessons).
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

const renderSettings = () =>
  render(
    <OfflineProvider>
      <I18nProvider lang="th" dir="ltr">
        <SettingsScreen />
      </I18nProvider>
    </OfflineProvider>,
  );

beforeEach(() => {
  usePrefsStore.setState({ lang: "th", theme: "system", hydrated: true });
  useProgressStore.setState({ tawaf: 3, sai: 2, stepsDone: ["step-1"], hydrated: true, hydratedAt: 1 });
  usePrepStore.setState({ status: "none", doneAt: null, missing: { dua: 0, places: 0, routes: 0, lessons: 0, audio: 0 } });
});

describe("S-19 language + theme", () => {
  it("shows the current language and persists a switch", () => {
    renderSettings();
    const group = screen.getByRole("group", { name: "เปลี่ยนภาษา" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons[0]).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(buttons[1]);
    expect(usePrefsStore.getState().lang).toBe("en");
  });

  it("persists the theme choice", () => {
    renderSettings();
    fireEvent.click(screen.getByRole("button", { name: "มืด" }));
    expect(usePrefsStore.getState().theme).toBe("dark");
  });
});

describe("S-19 rows", () => {
  it("links the disclaimer and shows the version", () => {
    renderSettings();
    expect(screen.getByRole("link", { name: /คำแนะนำทั่วไป/ })).toHaveAttribute("href", "/more/about/disclaimer/");
    expect(screen.getByText("เวอร์ชัน 0.1.0")).toBeInTheDocument();
  });

  it("routes the offline status row to S-16 and the prepare CTA to S-2 (T-040/T-042)", () => {
    renderSettings();
    expect(screen.getByText("ยังไม่พร้อม")).toBeInTheDocument();
    expect(screen.getByTestId("settings-offline-status")).toHaveAttribute("href", "/more/offline/");
    expect(screen.getByTestId("settings-offline-prepare")).toHaveAttribute("href", "/more/offline/prepare/");
    // S-17 is the service-worker fallback; a settings row must never send a pilgrim there.
    expect(document.querySelector('a[href="/offline/"]')).toBeNull();
  });
});

describe("S-19 reset-all", () => {
  it("confirms first and clears progress but keeps prefs", () => {
    usePrefsStore.setState({ lang: "ar", theme: "dark", hydrated: true });
    renderSettings();
    fireEvent.click(screen.getByRole("button", { name: /รีเซ็ตความคืบหน้าทั้งหมด/ }));
    expect(useProgressStore.getState().tawaf).toBe(3);
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("จะล้างตัวนับฏอวาฟ สะแอ และขั้นตอนที่ทำแล้วทั้งหมด");
    fireEvent.click(within(dialog).getByRole("button", { name: "ยืนยัน" }));
    expect(useProgressStore.getState().tawaf).toBe(0);
    expect(useProgressStore.getState().sai).toBe(0);
    expect(useProgressStore.getState().stepsDone).toEqual([]);
    expect(usePrefsStore.getState().lang).toBe("ar");
    expect(usePrefsStore.getState().theme).toBe("dark");
  });
});
