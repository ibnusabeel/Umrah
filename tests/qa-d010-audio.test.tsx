/**
 * QA — D-010 no-audio v1 contract (SPEC §C-5, DESIGN rev9 C-30/C-31; narrowed by D-012).
 *
 * Independent of Dev's `tests/dua-library.test.tsx` / `tests/audio.test.tsx`:
 *   - the gap component is still bound to `audioRef === null` (a NON-NULL fixture must not show it);
 *   - the gap is static (no role, no live region, no control, no icon) and, if ever mounted inside
 *     a card, sits outside that card's link;
 *   - D-012 (v2.1): the per-record gap is NOT mounted on any v2 screen — the du'a card, du'a
 *     detail, guide step card and place detail say nothing about audio; the limitation is stated
 *     once per screen by C-31. Those tests assert ABSENCE so the sentence cannot creep back;
 *   - the limitation notice renders the normative TH/EN/AR copy and is static;
 *   - no component renders `prep.missing.audio` / `prep.section.audio`. `routes.offline` /
 *     `routes.prepare` became built pages in T-040/T-042, so linking them is correct (see
 *     tests/home.test.tsx and tests/settings.test.tsx);
 *   - CREDITS has one not-sourced row per shipped du'a record and no clip.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { AudioGapNote } from "@/components/content/AudioGapNote";
import { LimitationNotice } from "@/components/content/LimitationNotice";
import { DuaCard } from "@/components/dua/DuaCard";
import type { Dua } from "@/lib/schemas";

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

const FIXTURE: Dua = {
  id: "dua-fixture",
  situations: ["tawaf"],
  titleTH: "ดุอาทดสอบ",
  arabic: "بِسْمِ اللَّهِ",
  translationTH: "ด้วยพระนามของอัลลอฮ์",
  audioRef: null,
  sourceRef: "test fixture",
};

const withLang = (lang: "th" | "en" | "ar", node: React.ReactNode) =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      {node}
    </I18nProvider>,
  );

const COPY = {
  th: {
    limitation: "เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้ — ข้อความอาหรับและคำแปลไทยครบถ้วน",
  },
  en: {
    limitation:
      "This version does not include recorded recitation — the Arabic text and Thai meaning are complete.",
  },
  ar: {
    limitation:
      "لا يتضمّن هذا الإصدار تسجيلات صوتية. النص العربي والمعنى التايلاندي مكتملة.",
  },
} as const;

function sourceFiles(dir: string): string[] {
  const root = resolve(process.cwd(), dir);
  const out: string[] = [];
  for (const name of readdirSync(root)) {
    const full = join(root, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(join(dir, name)));
    else if ([".ts", ".tsx"].includes(extname(name))) out.push(full);
  }
  return out;
}

/** True when the element or any ancestor is a live region / alert (must be false for C-30/C-31). */
function insideLiveRegion(element: Element | null): boolean {
  for (let node = element; node; node = node.parentElement) {
    if (node.hasAttribute("aria-live")) return true;
    if (node.getAttribute("role") === "alert" || node.getAttribute("role") === "status") return true;
  }
  return false;
}

describe("C-30 gap component binding (D-010, narrowed by D-012)", () => {
  it("renders only when audioRef is null", () => {
    const { rerender } = withLang("th", <AudioGapNote variant="record" audioRef={null} />);
    expect(screen.getByTestId("audio-gap")).toHaveTextContent(COPY.th.limitation);

    rerender(
      <I18nProvider lang="th" dir="ltr">
        <AudioGapNote variant="record" audioRef="dua-fixture" />
      </I18nProvider>,
    );
    expect(screen.queryByTestId("audio-gap")).toBeNull();
  });

  it("is static: a plain paragraph with no role, no live region and no control", () => {
    withLang("th", <AudioGapNote variant="step" audioRef={null} />);
    const gap = screen.getByTestId("audio-gap");
    expect(gap.tagName).toBe("P");
    expect(gap.getAttribute("role")).toBeNull();
    expect(gap.getAttribute("aria-live")).toBeNull();
    expect(gap.getAttribute("tabindex")).toBeNull();
    expect(insideLiveRegion(gap)).toBe(false);
    expect(within(gap).queryByRole("button")).toBeNull();
    expect(gap.querySelector("svg")).toBeNull();
    expect(gap.className).not.toMatch(/danger|destructive|error/);
    expect(gap).toHaveTextContent(COPY.th.limitation);
  });

  // D-012: the sentence the owner asked us to remove used to repeat on every card. The component
  // survives for the v1.1 play-control slot, but no screen may mount it again by accident.
  it("is not mounted on the Du'a card, with or without a clip", () => {
    const { rerender } = withLang("th", <DuaCard dua={FIXTURE} />);
    expect(screen.queryByTestId("audio-gap")).toBeNull();

    rerender(
      <I18nProvider lang="th" dir="ltr">
        <DuaCard dua={{ ...FIXTURE, audioRef: "dua-fixture" }} />
      </I18nProvider>,
    );
    expect(screen.queryByTestId("audio-gap")).toBeNull();
  });
});

describe("C-31 limitation notice (D-010)", () => {
  for (const lang of ["th", "en", "ar"] as const) {
    it(`renders the normative ${lang.toUpperCase()} copy as a static aside`, () => {
      withLang(lang, <LimitationNotice screen={lang === "th" ? "guide" : "dua"} />);
      const notice = screen.getByTestId("audio-limitation");
      expect(notice.tagName).toBe("ASIDE");
      expect(notice.getAttribute("role")).toBeNull();
      expect(notice.getAttribute("aria-live")).toBeNull();
      expect(notice.getAttribute("tabindex")).toBeNull();
      expect(insideLiveRegion(notice)).toBe(false);
      expect(within(notice).queryByRole("button")).toBeNull();
      expect(notice.querySelector("svg")).toBeNull();
      expect(notice.className).toContain("sky-soft");
      expect(notice.className).not.toMatch(/danger|destructive|error/);
      expect(notice).toHaveTextContent(COPY[lang].limitation);
    });
  }
});

describe("D-010 static guards", () => {
  it("no component renders prep.missing.audio / prep.section.audio", () => {
    const forbidden = [/prep\.missing\.audio/, /prep\.section\.audio/];
    const hits: string[] = [];
    for (const file of [...sourceFiles("app"), ...sourceFiles("components")]) {
      const text = readFileSync(file, "utf8");
      for (const pattern of forbidden) {
        if (pattern.test(text)) hits.push(`${file} :: ${pattern}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("the prepare walk never names an audio section", () => {
    // D-010: v1 ships no audio pack, so a prepared device must never be described as holding one.
    // `routes.offline` / `routes.prepare` are ordinary built pages (T-040/T-042) and may be linked.
    const hits: string[] = [];
    for (const file of [...sourceFiles("app"), ...sourceFiles("components")]) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/prep\.section\.([a-zA-Z.]+)/g)) {
        if (match[1].startsWith("audio")) hits.push(`${file} :: ${match[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("CREDITS records one not-sourced row per du'a, no clip row and no media file ships", () => {
    const credits = readFileSync(resolve(process.cwd(), "public", "audio", "CREDITS.md"), "utf8");
    const section = credits.split("## Not sourced")[1]?.split("## Licensing note")[0] ?? "";
    const rows = section.split("\n").filter((line) => line.startsWith("| `dua-"));
    // T-037 expanded the library past the D-010 census; completeness is per record, not a count.
    const records = (JSON.parse(readFileSync(resolve(process.cwd(), "data", "duas.json"), "utf8")) as {
      items: { id: string }[];
    }).items;
    expect(rows).toHaveLength(records.length);
    expect(credits).not.toMatch(/\.mp3/i);

    const media = readdirSync(resolve(process.cwd(), "public", "audio")).filter((name) =>
      /\.(mp3|wav|ogg|m4a|aac)$/i.test(name),
    );
    expect(media).toEqual([]);
  });
});
