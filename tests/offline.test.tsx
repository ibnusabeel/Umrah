/**
 * Offline/online provider + S-16 chip + S-17 first-run copy (T-012).
 * The chip is a polite status (never assertive) and disappears while online.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { OfflineProvider } from "@/components/system/OfflineProvider";
import { OfflineChip } from "@/components/system/OfflineChip";
import { FirstRunOffline } from "@/components/offline/FirstRunOffline";

const renderChip = (online: boolean) =>
  render(
    <OfflineProvider initialOnline={online}>
      <I18nProvider lang="th" dir="ltr">
        <OfflineChip />
      </I18nProvider>
    </OfflineProvider>,
  );

describe("S-16 offline chip (T-012)", () => {
  it("announces politely when offline", () => {
    renderChip(false);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("คุณใช้งานแบบออฟไลน์ได้ตามปกติ");
    expect(status).not.toHaveAttribute("aria-live", "assertive");
  });

  it("renders nothing while online", () => {
    renderChip(true);
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("S-17 first-run offline copy (T-012 shell)", () => {
  it("renders the deck copy and a retry action", () => {
    render(
      <I18nProvider lang="th" dir="ltr">
        <FirstRunOffline onRetry={() => {}} />
      </I18nProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ต้องต่ออินเทอร์เน็ตหนึ่งครั้งก่อน");
    expect(screen.getByRole("button", { name: "ลองอีกครั้ง" })).toBeInTheDocument();
    expect(screen.queryByText(/error/i)).toBeNull();
  });
});
