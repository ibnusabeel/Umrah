/**
 * BottomNav C-1 + AppShell (T-008).
 * Asserts the contract from DESIGN §Component library / §RTL rules: four labelled tabs,
 * `aria-current="page"` on exactly one, Thai/EN/AR labels, and DOM order (mirrored by `dir`).
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import { NAV_ITEMS, activeTab, BottomNav } from "@/components/system/BottomNav";
import { I18nProvider } from "@/components/system/I18nProvider";
import { routes } from "@/lib/routes";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => currentPath,
}));

let currentPath = "/";

const renderNav = (path: string, lang: "th" | "en" | "ar" = "th") => {
  currentPath = path;
  return render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <BottomNav />
    </I18nProvider>,
  );
};

describe("activeTab()", () => {
  it("maps routes to the four tabs", () => {
    expect(activeTab("/")).toBe("home");
    expect(activeTab("/guide/")).toBe("guide");
    expect(activeTab("/counter/")).toBe("counter");
    expect(activeTab("/more/")).toBe("more");
    expect(activeTab("/dua/dua-safa/")).toBe("more");
    expect(activeTab("/learn/lesson-ihram/quiz/")).toBe("more");
    expect(activeTab("/settings/")).toBe("more");
    expect(activeTab("/unknown/")).toBeNull();
  });
});

describe("B-004 — one URL producer", () => {
  it("takes every tab href from lib/routes.ts, never a literal path", () => {
    expect(NAV_ITEMS.map((item) => item.href)).toEqual([
      routes.home,
      routes.guide(),
      routes.counter(),
      routes.more,
    ]);
    const source = readFileSync("components/system/BottomNav.tsx", "utf8");
    expect(source).not.toMatch(/href:\s*["']\//);
  });
});

describe("BottomNav C-1", () => {
  it("renders exactly four labelled tabs in Home·Guide·Counter·More order", () => {
    renderNav("/");
    const nav = screen.getByRole("navigation");
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(4);
    expect(links.map((l) => l.textContent)).toEqual(["หน้าหลัก", "คู่มือ", "ตัวนับ", "เพิ่มเติม"]);
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/", "/guide/", "/counter/", "/more/"]);
    expect(NAV_ITEMS).toHaveLength(4);
  });

  it("marks exactly one tab aria-current=page", () => {
    renderNav("/counter/");
    const nav = screen.getByRole("navigation");
    const current = within(nav)
      .getAllByRole("link")
      .filter((l) => l.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("ตัวนับ");
  });

  it("speaks the current chrome language", () => {
    renderNav("/", "en");
    expect(screen.getByRole("navigation").textContent).toContain("Home");
    renderNav("/", "ar");
    expect(screen.getAllByRole("navigation").at(-1)?.textContent).toContain("الرئيسية");
  });
});
