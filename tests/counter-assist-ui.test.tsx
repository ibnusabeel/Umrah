import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { OfflineProvider } from "@/components/system/OfflineProvider";
import { CounterCueBanner } from "@/components/counter/CounterCueBanner";
import { CounterDuaDrawer } from "@/components/counter/CounterDuaDrawer";
import { CounterScreen } from "@/components/counter/CounterScreen";
import { useBookmarksStore } from "@/stores/bookmarks";
import { emptyModeSession, useCounterSessionStore } from "@/stores/counter-session";
import { useProgressStore } from "@/stores/progress";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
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

describe("CounterCueBanner, CounterDuaDrawer, and tap guard", () => {
  beforeEach(() => {
    useProgressStore.setState({ tawaf: 0, sai: 0, stepsDone: [], hydrated: true, hydratedAt: 1 });
    useBookmarksStore.setState({ duaIds: ["dua-zamzam"], mustajabPages: [], hydrated: true });
    useCounterSessionStore.setState({
      tawaf: emptyModeSession(),
      sai: emptyModeSession(),
      wakeLockEnabled: false,
      motionEnabled: false,
      gpsEnabled: false,
      gpsAutoCount: false,
      tapGuardEnabled: false,
      hydrated: true,
    });
  });

  it("shows round-aware Tawaf and Sa'i direction cues and hides at cap", () => {
    const { rerender } = render(
      <I18nProvider lang="th" dir="ltr">
        <CounterCueBanner mode="tawaf" value={1} cap={7} />
      </I18nProvider>,
    );
    expect(screen.getByText(/กำลังเดินรอบที่ 2.*รอมัล/)).toBeInTheDocument();

    rerender(
      <I18nProvider lang="th" dir="ltr">
        <CounterCueBanner mode="sai" value={0} cap={7} />
      </I18nProvider>,
    );
    expect(screen.getByText(/กำลังเดินเที่ยวที่ 1: เศาะฟา ไป มัรวะฮ์/)).toBeInTheDocument();

    rerender(
      <I18nProvider lang="th" dir="ltr">
        <CounterCueBanner mode="sai" value={1} cap={7} />
      </I18nProvider>,
    );
    expect(screen.getByText(/กำลังเดินเที่ยวที่ 2: มัรวะฮ์ ไป เศาะฟา/)).toBeInTheDocument();

    rerender(
      <I18nProvider lang="th" dir="ltr">
        <CounterCueBanner mode="sai" value={7} cap={7} />
      </I18nProvider>,
    );
    expect(screen.queryByText(/กำลังเดินเที่ยวที่/)).toBeNull();
  });

  it("expands Quick Du'a drawer with mode-matched and saved du'as", () => {
    render(
      <I18nProvider lang="th" dir="ltr">
        <CounterDuaDrawer mode="tawaf" />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /ดุอาอ์ขณะเดิน/ }));
    expect(screen.getByText("ดุอาที่หินดำ")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /ที่บุ๊กมาร์ก/ }));
    expect(screen.getByText("ดุอาดื่มน้ำซัมซัม")).toBeInTheDocument();
  });

  it("prompts confirmation on rapid tap when tapGuardEnabled is true", () => {
    useCounterSessionStore.setState({ tapGuardEnabled: true });
    render(
      <OfflineProvider>
        <I18nProvider lang="th" dir="ltr">
          <CounterScreen />
        </I18nProvider>
      </OfflineProvider>,
    );

    const plusBtn = screen.getByRole("button", { name: /เพิ่มรอบฏอวาฟหนึ่งรอบ/ });
    fireEvent.click(plusBtn);
    expect(useProgressStore.getState().tawaf).toBe(1);

    fireEvent.click(plusBtn);
    expect(useProgressStore.getState().tawaf).toBe(1);
    expect(screen.getByRole("alertdialog")).toHaveTextContent("แตะเพิ่มรอบเร็วผิดปกติ?");

    fireEvent.click(screen.getByRole("button", { name: "ยืนยัน" }));
    expect(useProgressStore.getState().tawaf).toBe(2);
  });
});
