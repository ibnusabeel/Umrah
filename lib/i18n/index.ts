import { th, type TranslateKey } from "./th";
import { en } from "./en";
import { ar } from "./ar";

export type { TranslateKey };
export type Lang = "th" | "en" | "ar";
export const LANGS: readonly Lang[] = ["th", "en", "ar"] as const;

export const dictionaries: Record<Lang, Record<TranslateKey, string>> = { th, en, ar };

/** `ar` renders RTL; `th` and `en` are LTR (DESIGN §RTL rules). */
export const dirOf = (lang: Lang): "ltr" | "rtl" => (lang === "ar" ? "rtl" : "ltr");

export type TParams = Record<string, string | number>;

/**
 * Interpolates `{x}` placeholders. Missing params leave the placeholder visible rather than
 * printing "undefined" — QA's placeholder scan then catches the bug instead of the user.
 */
export function translate(lang: Lang, key: TranslateKey, params?: TParams): string {
  const template = dictionaries[lang][key] ?? th[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

/** Curried t(): `t("home.progress.steps", { n: 2 })`. The key type is `keyof typeof th`, so an unknown key fails `tsc`. */
export const createT =
  (lang: Lang) =>
  (key: TranslateKey, params?: TParams): string =>
    translate(lang, key, params);
