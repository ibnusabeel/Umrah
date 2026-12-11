"use client";

import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * C-20 DisclaimerBlock (T-034; DESIGN S-14 / C-20).
 * A visible in-line `aside` at the top of Section B, not a dismissible toast. The short C-3.5
 * sentence is always on screen; the anchor opens the full S-15 text. AR copy has no trailing "›",
 * so AR gets an icon chevron instead (DESIGN §RTL).
 */
export function DisclaimerBlock({ className }: { className?: string }) {
  const { t, lang } = useI18n();

  return (
    <aside
      aria-label={t("disclaimer.title")}
      data-testid="disclaimer-block"
      className={cn("rounded-md border border-gold bg-gold-soft p-3", className)}
    >
      <p className="flex items-start gap-2 text-bodysm text-gold-ink">
        <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>{t("disclaimer.short")}</span>
      </p>
      <Link
        href={routes.disclaimer}
        className="mt-1 inline-flex min-h-touch items-center gap-1 text-label text-primary underline underline-offset-2"
      >
        <span>{t("conditions.disclaimerAnchor")}</span>
        {lang === "ar" ? <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" /> : null}
      </Link>
    </aside>
  );
}
