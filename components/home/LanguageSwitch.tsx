"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

const SELF_NAME = { th: "ไทย", en: "EN", ar: "AR" } as const;

/** Compact language control; labels stay self-identifying without taking the header. */
export function LanguageSwitch({
  value,
  onChange,
  label,
  className,
}: {
  value: "th" | "en" | "ar";
  onChange: (lang: "th" | "en" | "ar") => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex h-11 items-center gap-1 rounded-full border border-line bg-surface/70 p-0.5", className)}>
      {(["th", "en", "ar"] as const).map((lang) => {
        const active = value === lang;
        return (
          <button
            key={lang}
            type="button"
            lang={lang}
            aria-label={lang === "th" ? "ไทย" : lang === "en" ? "English" : "العربية"}
            aria-pressed={active}
            onClick={() => onChange(lang)}
            className={cn(
              className === "contents" ? "grid min-h-touch place-items-center rounded-full border px-3 font-ui text-bodysm transition-colors duration-fast" : "grid size-11 min-w-11 place-items-center rounded-full px-1 font-ui text-[0.7rem] transition-colors duration-fast",
              active ? "bg-primary font-semibold text-primary-foreground" : "border-line bg-surface/60 text-text-muted hover:text-text",
            )}
          >
            {SELF_NAME[lang]}
          </button>
        );
      })}
    </div>
  );
}



