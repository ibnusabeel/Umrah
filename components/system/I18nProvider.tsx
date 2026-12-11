"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { createT, translate, type Lang, type TParams, type TranslateKey } from "@/lib/i18n";

type I18nValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: (key: TranslateKey, params?: TParams) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

/**
 * Held inside AppShell so presentational components can read the current language without
 * prop-drilling. Server-rendered children receive the default (th) dictionary in every language
 * — the response is identical whichever language a cached-by-SW page is requested in, which is
 * what lets the SW cache one copy of each page (ARCH §Per-language pages).
 */
export function I18nProvider({ lang, dir, children }: { lang: Lang; dir: "ltr" | "rtl"; children: ReactNode }) {
  const value = useMemo<I18nValue>(
    () => ({ lang, dir, t: (key, params) => translate(lang, key, params) }),
    [lang, dir],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  // Safe fallback for unit tests / isolated stories: Thai is the documented default.
  return ctx ?? { lang: "th", dir: "ltr", t: createT("th") };
}

/** Same value, but `null` outside a provider — for hooks that must work in error boundaries. */
export function useI18nOptional(): I18nValue | null {
  return useContext(I18nContext);
}
