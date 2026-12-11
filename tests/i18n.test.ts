/**
 * Typed i18n dictionary tests (T-004).
 * - Key sets identical in TH/EN/AR (the type system enforces it too; this catches runtime edits).
 * - AR strings contain no Western arrow glyphs (DESIGN §RTL rules, rev3) — chevrons are icons.
 * - `t()` interpolation; missing params leave the placeholder visible (no "undefined").
 * - Placeholder sets match across languages so a translation cannot silently drop `{n}`.
 * - `lib/content.ts` `pick()` TH fallback + `pending` flag (C-3.6, DATA-MODEL §2.2).
 */
import { describe, expect, it } from "vitest";
import { th, type TranslateKey } from "@/lib/i18n/th";
import { en } from "@/lib/i18n/en";
import { ar } from "@/lib/i18n/ar";
import { translate, LANGS, dirOf, dictionaries } from "@/lib/i18n";
import { pick, pickList } from "@/lib/content";

const placeholders = (value: string): string[] => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("i18n dictionaries", () => {
  it("has identical key sets in TH/EN/AR", () => {
    const thKeys = Object.keys(th).sort();
    expect(Object.keys(en).sort()).toEqual(thKeys);
    expect(Object.keys(ar).sort()).toEqual(thKeys);
  });

  it("has no empty or whitespace-only string", () => {
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(dictionaries[lang])) {
        expect(value.trim(), `${lang}.${key}`).not.toBe("");
      }
    }
  });

  it("uses the same placeholders in every language", () => {
    for (const key of Object.keys(th) as TranslateKey[]) {
      expect(placeholders(en[key]), `en.${key}`).toEqual(placeholders(th[key]));
      expect(placeholders(ar[key]), `ar.${key}`).toEqual(placeholders(th[key]));
    }
  });

  it("contains no Western arrow glyphs in AR strings", () => {
    const banned = /[›‹←→]/;
    const offenders = Object.entries(ar).filter(([, value]) => banned.test(value));
    expect(offenders).toEqual([]);
  });

  it("keeps the Thai source exact for a couple of anchored keys", () => {
    expect(th["app.name"]).toBe("Umrah Buddy");
    expect(th["nav.home"]).toBe("หน้าหลัก");
  });
});

describe("translate()", () => {
  it("interpolates numeric and string params", () => {
    expect(translate("th", "home.progress.steps", { n: 2 })).toBe("ขั้นตอน 2/8");
    expect(translate("en", "home.progress.tawaf", { n: 3 })).toBe("You have completed 3/7 tawaf rounds");
    expect(translate("ar", "counter.live", { n: 3 })).toBe("الشوط 3 من 7");
  });

  it("does not leak undefined for a missing placeholder", () => {
    expect(translate("th", "home.progress.steps")).toBe("ขั้นตอน {n}/8");
  });
});

describe("direction", () => {
  it("maps languages to the documented direction", () => {
    expect(dirOf("ar")).toBe("rtl");
    expect(dirOf("th")).toBe("ltr");
    expect(dirOf("en")).toBe("ltr");
  });
});

describe("content pick() (SPEC C-3.6, DATA-MODEL §2.2)", () => {
  const step = { titleTH: "ไทย", titleEN: "English", titleAR: "", summaryTH: "สรุป", summaryEN: "   " } as never;

  it("returns the requested language when present", () => {
    expect(pick(step, "title", "EN")).toEqual({ value: "English", pending: false });
    expect(pick(step, "title", "TH")).toEqual({ value: "ไทย", pending: false });
  });

  it("falls back to Thai with pending=true when EN/AR is missing or blank", () => {
    expect(pick(step, "title", "AR")).toEqual({ value: "ไทย", pending: true });
    expect(pick(step, "summary", "EN")).toEqual({ value: "สรุป", pending: true });
  });

  it("is never pending for TH", () => {
    expect(pick(step, "summary", "TH")).toEqual({ value: "สรุป", pending: false });
  });

  it("picks arrays wholesale and never mixes element-by-element", () => {
    const place = { doHereTH: ["หนึ่ง", "สอง"], doHereEN: [], doHereAR: ["أربعة"] } as never;
    expect(pickList(place, "doHere", "AR")).toEqual({ value: ["أربعة"], pending: false });
    expect(pickList(place, "doHere", "EN")).toEqual({ value: ["หนึ่ง", "สอง"], pending: true });
  });
});
