/**
 * applyLocale() — DESIGN rev4 note 1: language is client-store only, so a switch must update
 * `<html lang dir>`, the title and the description meta in one place.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { applyLocale } from "@/stores/prefs";

describe("applyLocale()", () => {
  beforeEach(() => {
    document.documentElement.lang = "th";
    document.documentElement.dir = "ltr";
    document.documentElement.className = "";
  });

  it("sets dir=rtl and the Arabic title for AR", () => {
    applyLocale("ar", "light", "سؤال وجواب");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.title).toContain("سؤال وجواب");
  });

  it("flips back to LTR for TH", () => {
    applyLocale("ar", "light", "سؤال وجواب");
    applyLocale("th", "light", "ถาม-ตอบ");
    expect(document.documentElement.lang).toBe("th");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("applies the dark class only for an explicit dark theme", () => {
    applyLocale("th", "dark", "Umrah Buddy");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    applyLocale("th", "light", "Umrah Buddy");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
