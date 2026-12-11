/**
 * Base kit components (T-007): Banner, EmptyState, ErrorState, Skeleton, ProgressBar.
 * Each test asserts the a11y contract from DESIGN §Component library, not pixel output.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// next/link only adds the trailing slash after hydration with trailingSlash:true; unit tests
// assert the href we hand it, so render <a> and keep the contract check meaningful.
vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
import { Banner } from "@/components/system/Banner";
import { EmptyState } from "@/components/system/EmptyState";
import { ErrorState, isBannedErrorCopy } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { ProgressBar } from "@/components/system/ProgressBar";

describe("C-23 Banner", () => {
  it("uses role=alert only for storage", () => {
    const { rerender } = render(<Banner kind="storage" message="storage" />);
    expect(screen.getByRole("alert")).toHaveTextContent("storage");
    rerender(<Banner kind="info" message="info" />);
    expect(screen.getByRole("status")).toHaveTextContent("info");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders a dismiss control only when dismissible", () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Banner kind="offline" message="offline" />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Banner kind="offline" message="offline" onDismiss={onDismiss} />);
    screen.getByRole("button", { name: "ปิด" }).click();
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe("C-15 EmptyState", () => {
  it("renders title, body and both actions", () => {
    render(
      <EmptyState
        title="ไม่พบดุอาอ์สำหรับ “ซัมซัมนี้”"
        body="ลองใช้คำสั้นลง"
        primary={{ label: "ล้างคำค้นหา", onClick: () => {} }}
        secondary={{ label: "ดูทุกสถานการณ์", href: "/dua/" }}
      />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("ซัมซัมนี้");
    expect(screen.getByRole("button", { name: "ล้างคำค้นหา" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ดูทุกสถานการณ์" })).toHaveAttribute("href", "/dua/");
  });

  it("is not an alert", () => {
    render(<EmptyState title="empty" />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("C-17 ErrorState", () => {
  it("flags the banned generic strings", () => {
    expect(isBannedErrorCopy("Something went wrong")).toBe(true);
    expect(isBannedErrorCopy("เกิดข้อผิดพลาด")).toBe(true);
    expect(isBannedErrorCopy("حدث خطأ")).toBe(true);
    expect(isBannedErrorCopy("ขั้นตอนนี้มีปัญหา — ลองใหม่อีกครั้ง")).toBe(false);
  });

  it("renders retry and home actions", () => {
    const retry = vi.fn();
    render(
      <ErrorState
        title="ขั้นตอนนี้มีปัญหา — ลองใหม่อีกครั้ง"
        body="ลองโหลดหน้านี้ใหม่"
        retry={{ label: "ลองอีกครั้ง", onClick: retry }}
        home={{ label: "กลับหน้าหลัก" }}
      />,
    );
    screen.getByRole("button", { name: "ลองอีกครั้ง" }).click();
    expect(retry).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "กลับหน้าหลัก" })).toHaveAttribute("href", "/");
  });
});

describe("C-16 Skeleton", () => {
  it("is always aria-hidden", () => {
    const { container } = render(<Skeleton lines={3} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("C-27 ProgressBar", () => {
  it("exposes a progressbar with the visible N/M text as its value text", () => {
    render(<ProgressBar value={3} max={8} label="ทำแล้ว 3/8" />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "3");
    expect(bar).toHaveAttribute("aria-valuemax", "8");
    expect(bar).toHaveAttribute("aria-valuetext", "ทำแล้ว 3/8");
  });

  it("clamps out-of-range values", () => {
    render(<ProgressBar value={99} max={8} label="x" />);
    expect(screen.getByRole("progressbar").firstElementChild).toHaveStyle({ width: "100%" });
  });
});
