"use client";

import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * C-20 DisclaimerChip (T-030; DESIGN S-7 / C-20).
 * The chip is the "one anchored tap away" path to S-15 required by US-5 AC 6. It is sticky under
 * the app bar so it stays visible while the pilgrim scrolls a long answer. The deck's TH/EN copy
 * already ends in "›"; AR copy omits the glyph, so AR gets an icon chevron instead (DESIGN RTL).
 */
export function DisclaimerChip({ className }: { className?: string }) {
  const { t, lang } = useI18n();

  return (
    <div
      className={cn(
        "sticky top-sticky-bar z-[9] -mx-gutter bg-bg/95 px-gutter py-2 backdrop-blur",
        className,
      )}
    >
      <Link
        href={routes.disclaimer}
        data-testid="disclaimer-chip"
        className="inline-flex min-h-touch items-center gap-2 rounded-full border border-gold bg-gold-soft px-3 text-caption text-gold-ink"
      >
        <ShieldCheck aria-hidden className="size-4 shrink-0" />
        <span>{t("disclaimer.short")}</span>
        {lang === "ar" ? <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" /> : null}
      </Link>
    </div>
  );
}
