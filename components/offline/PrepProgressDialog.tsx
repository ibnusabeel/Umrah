"use client";

import { AlertCircle } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { ProgressBar } from "@/components/system/ProgressBar";
import type { PrepSection } from "@/lib/prep";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * S-23 Offline-preparation progress (DESIGN S-23; T-042).
 *
 * A non-dismissible-by-scrim modal with no cancel button: interruption creates a half-prepared
 * state (A-7). It closes on completion; a network loss pauses and offers retry.
 * `role="progressbar"` is updated at section granularity only (never per percent) and the status
 * copy is polite. **No audio phase or count (D-010).**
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

export type PrepPhase = "running" | "network" | "error";

export type PrepProgressDialogProps = {
  open: boolean;
  phase: PrepPhase;
  done: number;
  total: number;
  section: PrepSection | null;
  onRetry: () => void;
  className?: string;
};

export function PrepProgressDialog({
  open,
  phase,
  done,
  total,
  section,
  onRetry,
  className,
}: PrepProgressDialogProps) {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-overlay px-gutter">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="prep-progress-title"
        data-testid="prep-progress"
        data-phase={phase}
        className={cn("w-full max-w-md rounded-lg bg-surface p-6 shadow-sheet", className)}
      >
        <h2 id="prep-progress-title" className="text-h3 text-text">
          {t("prep.title")}
        </h2>

        {phase === "running" ? (
          <>
            <p role="status" aria-live="polite" className="mt-3 text-body text-text tnum">
              {t("prep.running", { done, total })}
            </p>
            <ProgressBar value={done} max={total} label={t("prep.running", { done, total })} className="mt-3" />
            {section ? (
              <p className="mt-2 text-bodysm text-text-muted">
                {t("prep.saving", { section: t(SECTION_LABEL[section]) })}
              </p>
            ) : null}
            <p className="mt-3 text-caption text-text-muted">{t("prep.note")}</p>
          </>
        ) : phase === "network" ? (
          <div role="alert" className="mt-3 flex flex-col gap-3">
            <p className="flex items-start gap-2 text-body text-text">
              <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-ink" />
              {t("prep.error.net")}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-touch rounded-md bg-primary px-4 text-label text-primary-foreground"
            >
              {t("action.retry")}
            </button>
          </div>
        ) : (
          <p role="alert" className="mt-3 text-body text-text">
            {t("prep.error.sw")}
          </p>
        )}
      </div>
    </div>
  );
}
