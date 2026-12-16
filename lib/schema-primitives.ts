/**
 * Shared primitives for the /data content model — implements DATA-MODEL.md §2.
 *
 * Per-language fields are FLAT and SUFFIXED (`titleTH`/`titleEN`/`titleAR`), exactly as SPEC C-1
 * spells them, so `pick()` is one mechanical lookup and a typo is caught by `.strict()`.
 * TH is required and non-blank; EN/AR are optional and an empty/whitespace string counts as absent.
 */
import { z } from "zod";

export const LANGS_CONTENT = ["TH", "EN", "AR"] as const;
export type ContentLang = (typeof LANGS_CONTENT)[number];

/** Non-empty after trim. */
export const requiredText = z.string().trim().min(1);
/** Optional text; whitespace-only is normalised to undefined (treated as absent). */
export const optionalText = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().trim().min(1).optional(),
);
/** Optional array of non-empty strings; an empty array is treated as absent. */
export const optionalTextList = z.preprocess(
  (v) => (Array.isArray(v) && v.length === 0 ? undefined : v),
  z.array(requiredText).optional(),
);
/** Required array of non-empty strings. */
export const requiredTextList = z.array(requiredText);

/**
 * Rejects any value containing the draft sentinel `__`. T-014 flips the strict gate on; until then
 * the integrity test lists the sentinel hits instead of failing the schema parse (TASKS T-005).
 */
export const noDraftSentinel = (v: string): boolean => !v.includes("__");

/** Builds the per-language key set for one logical field, e.g. `localized("title")`. */
export const langKeys = (field: string) =>
  LANGS_CONTENT.map((lang) => `${field}${lang}` as const);

/** Asset paths only: a site-relative path under the app, never `..` (DATA-MODEL I-13). */
export const assetPath = z
  .string()
  .startsWith("/")
  .refine((p) => !p.split("/").includes(".."), "asset path must not traverse");

// ---------------------------------------------------------------------------------------------
// Enums — DATA-MODEL §2.3 (single source, TypeScript-first)
// ---------------------------------------------------------------------------------------------
export const BADGE = ["mandatory", "sunnah", "caution"] as const;
export type Badge = (typeof BADGE)[number];

export const SITUATION = [
  "tawaf",
  "sai",
  "zamzam",
  "entering-masjid",
  "talbiyah",
  "black-stone",
  "safa",
  "maqam",
  "after-umrah",
  "travel",
  // Client request 2026-10-21: deeper supplication content.
  "mustajab",      // ดุอามุสตะญาบ — times/places where du'a is answered
  "heart",         // ดุอาเพื่อจิตใจที่สงบ มั่นคง และอ่อนโยน
  "forgiveness",   // การขออภัยโทษ (อิสติฆฟาร)
] as const;
export type Situation = (typeof SITUATION)[number];

export const QA_CATEGORY = ["cat-women", "cat-crowd", "cat-ihram", "cat-compensation"] as const;
export type QaCategoryId = (typeof QA_CATEGORY)[number];

export const TERM_ID = [
  "term-tawaf",
  "term-sai",
  "term-ihram",
  "term-talbiyah",
  "term-yamani",
  "term-rukn",
  "term-fidyah",
] as const;
export type TermId = (typeof TERM_ID)[number];

export const PLACE_ID = [
  "place-black-stone",
  "place-maqam",
  "place-safa",
  "place-marwa",
  "place-rawdah",
  "place-kaaba",
  "place-rukn-yamani",
  "place-zamzam",
  "place-masjid-haram",
  "place-baqi",
] as const;
export type PlaceId = (typeof PLACE_ID)[number];

export const STEP_ID = ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "step-7", "step-8"] as const;
export type StepId = (typeof STEP_ID)[number];

/** Curated lucide subset — the only icon vocabulary `/data` may use (DATA-MODEL §6.2, I-13). */
export const ICONS = [
  "droplets",
  "footprints",
  "shield",
  "shield-check",
  "ban",
  "hand",
  "scissors",
  "flower-2",
  "heart",
  "heart-handshake",
  "users",
  "user",
  "crown",
  "moon",
  "sun",
  "sparkles",
  "alert-triangle",
  "alert-circle",
  "info",
  "map-pin",
  "book-open",
  "clock",
  "calendar",
  "timer",
] as const;
export type IconKey = (typeof ICONS)[number];
export const iconKey = z.enum(ICONS);

/** Shape fingerprint — bump only when a record shape changes (DATA-MODEL §7.1). */
export const CONTENT_SCHEMA = 1 as const;

// SPEC C-2: the 10 required du'a ids.
export const REQUIRED_DUA_IDS = [
  "dua-talbiyah",
  "dua-black-stone",
  "dua-between-corners",
  "dua-maqam",
  "dua-safa",
  "dua-sai",
  "dua-zamzam",
  "dua-enter-masjid",
  "dua-travel",
  "dua-after-umrah",
] as const;

/** SPEC C-1 / DATA-MODEL §3.1 fixed plan — step → recite refs + badge. */
export const STEP_PLAN: Record<StepId, { reciteRefs: readonly string[]; badge: Badge }> = {
  "step-1": { reciteRefs: ["dua-travel"], badge: "sunnah" },
  "step-2": { reciteRefs: ["dua-niyyah", "dua-talbiyah"], badge: "mandatory" },
  "step-3": { reciteRefs: ["dua-talbiyah"], badge: "sunnah" },
  "step-4": { reciteRefs: ["dua-enter-masjid"], badge: "sunnah" },
  "step-5": { reciteRefs: ["dua-black-stone", "dua-between-corners", "dua-maqam"], badge: "mandatory" },
  "step-6": { reciteRefs: ["dua-maqam"], badge: "sunnah" },
  "step-7": { reciteRefs: ["dua-safa", "dua-sai"], badge: "mandatory" },
  "step-8": { reciteRefs: ["dua-after-umrah"], badge: "mandatory" },
};

/** SPEC C-2 fixed situation mapping per required du'a id. */
export const DUA_PLAN: Record<string, readonly Situation[]> = {
  "dua-talbiyah": ["talbiyah"],
  "dua-black-stone": ["tawaf", "black-stone"],
  "dua-between-corners": ["tawaf"],
  "dua-maqam": ["tawaf", "maqam"],
  "dua-safa": ["sai", "safa"],
  "dua-sai": ["sai"],
  "dua-zamzam": ["zamzam"],
  "dua-enter-masjid": ["entering-masjid"],
  "dua-travel": ["travel"],
  "dua-after-umrah": ["after-umrah"],
};

/** DESIGN A-04 fixed place → du'a mapping (Rawdah has none). */
export const PLACE_PLAN: Record<PlaceId, string | null> = {
  "place-black-stone": "dua-black-stone",
  "place-maqam": "dua-maqam",
  "place-safa": "dua-safa",
  "place-marwa": "dua-sai",
  "place-rawdah": null,
  "place-kaaba": "dua-between-corners",
  "place-rukn-yamani": "dua-between-corners",
  "place-zamzam": "dua-zamzam",
  "place-masjid-haram": "dua-enter-masjid",
  "place-baqi": "dua-visit-grave",
};

/**
 * X-10 as a value rule (DATA-MODEL §5.1): lists every JSON pointer whose value contains the draft
 * sentinel. Kept out of the Zod refinements so the Wave 0 shape parse can run (TASKS T-005).
 */
export function draftSentinelViolations(value: unknown, path = ""): string[] {
  if (typeof value === "string") return value.includes("__") ? [`${path || "(root)"}: __DRAFT__ sentinel`] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => draftSentinelViolations(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      draftSentinelViolations(v, path ? `${path}.${k}` : k),
    );
  }
  return [];
}
