/**
 * T-044 — C-25 terminology tooltips (SPEC US-10 AC 1/2/4/E1/E2/E3; DESIGN §Terminology map +
 * §Terminology tooltip interaction).
 *
 * Proves the three layers independently of the screen specs:
 *   - `lib/terms-map` finds all 7 required terms, the aliases, and respects Latin word boundaries;
 *   - `computePopoverPosition` clamps to the viewport, flips above and bottom-sheets;
 *   - `TermTooltip` opens on click/Enter/Space, closes on Esc (returning focus) and on the close
 *     button, announces `term.opened` politely, and exposes the definition via `aria-describedby`;
 *   - `TermText` leaves a sentence intact and keeps a heading's accessible name whole (B-031).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { TermText } from "@/components/terms/TermText";
import { TermTooltip, computePopoverPosition } from "@/components/terms/TermTooltip";
import { findTerms } from "@/lib/terms-map";
import { termsById } from "@/lib/data";
import { th } from "@/lib/i18n/th";
import type { TermId } from "@/lib/schema-primitives";

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const REQUIRED: TermId[] = [
  "term-tawaf",
  "term-sai",
  "term-ihram",
  "term-talbiyah",
  "term-yamani",
  "term-rukn",
  "term-fidyah",
];

const renderWith = (ui: React.ReactNode, lang: "th" | "en" | "ar" = "th") =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      {ui}
    </I18nProvider>,
  );

beforeEach(() => {
  // jsdom has no layout engine: the popover falls back to an estimate when heights measure 0.
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 812 });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("lib/terms-map (US-10 AC 1 / AC 4)", () => {
  it("finds every one of the 7 required terms by its Thai name", () => {
    for (const id of REQUIRED) {
      const term = termsById.get(id)!;
      const matches = findTerms(`ข้อความ ${term.termTH} ต่อข้อความ`, "TH");
      expect(matches.map((match) => match.termId), `${id} (${term.termTH})`).toContain(id);
    }
  });

  it("finds the English names", () => {
    const matches = findTerms("During Tawaf and Sa'i, the Yemeni corner comes before the Black Stone.", "EN");
    expect(new Set(matches.map((match) => match.termId))).toEqual(
      new Set(["term-tawaf", "term-sai", "term-yamani"]),
    );
  });

  it("finds the Arabic forms in Arabic mode", () => {
    const matches = findTerms("الطواف والسعي والإحرام والفدية", "AR");
    expect(new Set(matches.map((match) => match.termId))).toEqual(
      new Set(["term-tawaf", "term-sai", "term-ihram", "term-fidyah"]),
    );
  });

  it("respects Latin word boundaries ('sai' never matches 'said')", () => {
    expect(findTerms("I said nothing", "EN")).toEqual([]);
  });

  it("prefers the longest needle at a position and never overlaps", () => {
    const matches = findTerms("Yemeni corner then tawaf", "EN");
    expect(matches[0].text).toBe("Yemeni corner");
    for (let index = 1; index < matches.length; index += 1) {
      expect(matches[index].start).toBeGreaterThanOrEqual(matches[index - 1].end);
    }
  });
});

describe("computePopoverPosition (US-10 E1 — never clipped at 375)", () => {
  const trigger = { top: 400, left: 180, width: 40, height: 20 };

  it("clamps both edges to the 16 px viewport margin at 375", () => {
    const position = computePopoverPosition(trigger, { width: 375, height: 812 }, { width: 320, height: 160 });
    expect(position.left).toBeGreaterThanOrEqual(16);
    expect(position.left + position.width).toBeLessThanOrEqual(375 - 16);
    expect(position.sheet).toBe(false);
  });

  it("flips above when there is no room below", () => {
    const position = computePopoverPosition(
      { top: 760, left: 100, width: 40, height: 20 },
      { width: 375, height: 812 },
      { width: 320, height: 160 },
    );
    expect(position.top).toBeLessThan(760);
    expect(position.top).toBeGreaterThanOrEqual(16);
  });

  it("becomes a bottom sheet on a very short viewport", () => {
    const position = computePopoverPosition(
      { top: 200, left: 100, width: 40, height: 20 },
      { width: 667, height: 375 },
      { width: 320, height: 300 },
    );
    expect(position.sheet).toBe(true);
  });
});

describe("C-25 TermTooltip (US-10 AC 1 / AC 2 / E2 / E3)", () => {
  it("opens the definition in the current UI language", () => {
    renderWith(<TermTooltip termId="term-tawaf" displayText="ฏอวาฟ" />);
    fireEvent.click(screen.getByTestId("term-trigger"));
    expect(screen.getByTestId("term-popover")).toHaveTextContent(termsById.get("term-tawaf")!.definitionTH);
  });

  it("announces term.opened politely while the popover is open", () => {
    renderWith(<TermTooltip termId="term-tawaf" displayText="ฏอวาฟ" />);
    fireEvent.click(screen.getByTestId("term-trigger"));
    const opened = th["term.opened"].replace("{explanation}", termsById.get("term-tawaf")!.definitionTH);
    expect(screen.getByRole("status")).toHaveTextContent(opened);
  });

  it("closes on Esc and returns focus to the term (no pointer needed)", () => {
    renderWith(<TermTooltip termId="term-tawaf" displayText="ฏอวาฟ" />);
    const trigger = screen.getByTestId("term-trigger");
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByTestId("term-popover")).toBeNull();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("opens with Enter and with Space", () => {
    renderWith(<TermTooltip termId="term-sai" displayText="สะแอ" />);
    const trigger = screen.getByTestId("term-trigger");
    fireEvent.keyDown(trigger, { key: "Enter" });
    fireEvent.click(trigger);
    expect(screen.getByTestId("term-popover")).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: "Escape" });
    fireEvent.keyDown(trigger, { key: " " });
    fireEvent.click(trigger);
    expect(screen.getByTestId("term-popover")).toBeInTheDocument();
  });

  it("closes from the close button", () => {
    renderWith(<TermTooltip termId="term-ihram" displayText="อิห์รอม" />);
    fireEvent.click(screen.getByTestId("term-trigger"));
    fireEvent.click(screen.getByRole("button", { name: th["term.dismiss"] }));
    expect(screen.queryByTestId("term-popover")).toBeNull();
  });

  it("exposes the definition through aria-describedby (E2)", () => {
    renderWith(<TermTooltip termId="term-fidyah" displayText="ฟิดยะห์" />);
    const trigger = screen.getByTestId("term-trigger");
    const describedBy = trigger.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent(termsById.get("term-fidyah")!.definitionTH);
  });

  it("renders the definition in the language's fallback chain in Arabic mode (E3)", () => {
    renderWith(<TermTooltip termId="term-rukn" displayText="รุกน์" />, "ar");
    fireEvent.click(screen.getByTestId("term-trigger"));
    // definitionAR is not authored yet: C-3.6 shows Thai content with the pending note, never blank.
    const popover = screen.getByTestId("term-popover");
    expect(popover).toHaveTextContent(termsById.get("term-rukn")!.definitionTH);
    expect(popover.textContent?.trim()).not.toBe("");
  });
});

describe("B-031 static guard — no heading wraps its own text in a term button", () => {
  it("every TermText rendered directly inside a heading uses heading mode", () => {
    // The failure mode B-031 describes is subtle enough that a new screen re-introduces it: an inline
    // term button inside an <h1>-<h6> folds the definition (an `sr-only` span referenced by
    // `aria-describedby`) into the heading's accessible name, so a screen reader reads the glossary
    // entry instead of the title. This guard walks the source and fails if a heading renders a
    // TermText without heading mode. It caught the S-14 card and S-7 category headings during T-018.
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.[jt]sx$/.test(entry.name)) files.push(full);
      }
    };
    walk(resolve(process.cwd(), "app"));
    walk(resolve(process.cwd(), "components"));

    const HEADING = new RegExp("<h[1-6]\\b[^>]*>([\\s\\S]*?)<\\/h[1-6]>", "g");
    const TERM = new RegExp("<TermText\\b[^>]*>", "g");
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(HEADING)) {
        for (const term of match[1].matchAll(TERM)) {
          if (!term[0].includes('as="heading"')) offenders.push(`${file} :: ${term[0]}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("TermText (US-10 + B-031 heading accessible name)", () => {
  it("wraps only the term and leaves the rest of the sentence as text", () => {
    renderWith(<TermText text="คุณทำฏอวาฟไปแล้ว 3/7 รอบ" />);
    const trigger = screen.getByTestId("term-trigger");
    expect(trigger).toHaveAttribute("data-variant", "inline");
    expect(trigger).toHaveTextContent("ฏอวาฟ");
    expect(screen.getByText(/ไปแล้ว 3\/7 รอบ/)).toBeInTheDocument();
  });

  it("returns a plain sentence when the string carries no term", () => {
    renderWith(<TermText text="ยังไม่ได้เริ่ม" />);
    expect(screen.queryByTestId("term-trigger")).toBeNull();
    expect(screen.getByText("ยังไม่ได้เริ่ม")).toBeInTheDocument();
  });

  it("keeps a heading's accessible name whole: the sentence is never wrapped in a button (B-031)", () => {
    renderWith(
      <h2>
        <TermText text="ขั้นที่ 5 ฏอวาฟ 7 รอบ" as="heading" />
      </h2>,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toHaveAccessibleName("ขั้นที่ 5 ฏอวาฟ 7 รอบ");
    const trigger = screen.getByTestId("term-trigger");
    expect(trigger).toHaveAttribute("data-variant", "icon");
    // Icon mode names the trigger with term.trigger, so the term is still discoverable by SR.
    expect(trigger).toHaveAccessibleName(th["term.trigger"].replace("{term}", termsById.get("term-tawaf")!.termTH));
    // The icon trigger must not contribute its description back into the heading's name.
    expect(trigger).not.toHaveAttribute("aria-describedby");
  });

  it("offers the trigger once per heading, not once per occurrence", () => {
    renderWith(
      <h2>
        <TermText text="ฏอวาฟ และ ฏอวาฟ" as="heading" />
      </h2>,
    );
    expect(screen.getAllByTestId("term-trigger")).toHaveLength(1);
  });
});
