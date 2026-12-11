"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Circle, ChevronRight } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import type { PrepSection, SectionResult } from "@/lib/prep";
import { routes } from "@/lib/routes";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * C-29 OfflinePrepList row (DESIGN S-2; T-042; D-010 rev9).
 *
 * Exactly the 8 content sections. **There is no audio row** — the audio section and audio-missing
 * keys must never render in v1 (D-010).
 *
 * Status is conveyed by icon AND text (never colour alone). The row is a link to its section, so a
 * pilgrim can also open it directly (DESIGN S-2 key interactions).
 */
const SECTION_LABEL: Record<PrepSection, TranslateKey> = {
  home: "prep.section.home",
  guide: "prep.section.guide",
  counter: "prep.section.counter",
  dua: "prep.section.dua",
  qa: "prep.section.qa",
  lessons: "prep.section.lessons",
  places: "prep.section.places",
  rules: "prep.section.rules",
  assets: "prep.section.home",
};

const SECTION_HREF: Record<Exclude<PrepSection, "assets">, string> = {
  home: routes.home,
  guide: routes.guide(),
  counter: routes.counter(),
  dua: routes.dua,
  qa: routes.qa(),
  lessons: routes.learn,
  places: routes.places,
  rules: routes.rules,
};

export type OfflinePrepListProps = {
  sections: readonly SectionResult[];
  className?: string;
};

export function OfflinePrepList({ sections, className }: OfflinePrepListProps) {
  const { t } = useI18n();

  return (
    <ul data-testid="prep-list" className={cn("flex flex-col gap-2", className)}>
      {sections
        .filter((section) => section.section !== "assets")
        .map((section) => {
          const ready = section.status === "ready";
          const partial = section.status === "partial" && section.missing < section.total;
          const Icon = ready ? CheckCircle2 : partial ? AlertTriangle : Circle;
          const statusText = ready
            ? t("action.done")
            : partial
              ? t("prep.partial")
              : t("home.offline.notYet");
          return (
            <li key={section.section}>
              <Link
                href={SECTION_HREF[section.section as Exclude<PrepSection, "assets">]}
                data-testid="prep-row"
                data-section={section.section}
                data-status={section.status}
                className="flex min-h-touch items-center gap-3 rounded-md border border-line bg-surface px-4 py-3 text-label text-text shadow-card hover:bg-surface-tint"
              >
                <Icon
                  aria-hidden
                  className={cn(
                    "size-5 shrink-0",
                    ready ? "text-primary" : partial ? "text-gold-ink" : "text-text-muted",
                  )}
                />
                <span className="min-w-0 flex-1">{t(SECTION_LABEL[section.section])}</span>
                <span className="shrink-0 text-caption text-text-muted">{statusText}</span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted rtl:-scale-x-100" />
              </Link>
            </li>
          );
        })}
    </ul>
  );
}
