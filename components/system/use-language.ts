"use client";

import { useI18nOptional } from "@/components/system/I18nProvider";
import { translate, type TParams, type TranslateKey } from "@/lib/i18n";

/**
 * `t()` for shell-level components that may render OUTSIDE I18nProvider (`error.tsx`,
 * `global-error.tsx`). Uses the provider when present; otherwise Thai, the documented default.
 */
export function useLanguage(): { t: (key: TranslateKey, params?: TParams) => string } {
  const ctx = useI18nOptional();
  if (ctx) return { t: ctx.t };
  return { t: (key, params) => translate("th", key, params) };
}
