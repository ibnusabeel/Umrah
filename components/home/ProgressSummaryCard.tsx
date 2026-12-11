"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { Skeleton } from "@/components/system/Skeleton";
import { SanctuaryScene } from "@/components/three/SanctuaryScene";
import { cn } from "@/lib/utils";

export type ProgressSummaryCardProps = {
  tawaf: number;
  sai: number;
  stepsDone: number;
  tawafNextTitle?: string;
  saiNextTitle?: string;
  href?: string;
  loading?: boolean;
  showSkeleton?: boolean;
  className?: string;
};

const TOTAL = 22;
const RING_R = 30;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Home hero: greeting, live progress and today's next action on one deep brand panel.
 *
 * v3: the panel opens on the courtyard itself — a lit mataf with the Kaaba at its centre — and the
 * numbers sit under it on solid brand. The scene is decoration (aria-hidden, no data), so the
 * sentences below remain the only source of truth for progress.
 */
export function ProgressSummaryCard({
  tawaf,
  sai,
  stepsDone,
  tawafNextTitle,
  saiNextTitle,
  href,
  loading = false,
  showSkeleton = false,
  className,
}: ProgressSummaryCardProps) {
  const { t } = useI18n();

  if (loading) {
    return showSkeleton ? (
      <Skeleton variant="card" className={cn("min-h-[19rem] rounded-lg", className)} />
    ) : (
      <div aria-hidden className={cn("min-h-[19rem] rounded-lg bg-brand", className)} />
    );
  }

  const none = tawaf === 0 && sai === 0 && stepsDone === 0;
  const percent = Math.round(((tawaf + sai + stepsDone) / TOTAL) * 100);
  const tawafDone = tawaf >= 7;
  const saiDone = sai >= 7;
  const dash = (RING_C * percent) / 100;

  const tawafSentence = tawafDone
    ? `${t("home.progress.tawaf.done")}${tawafNextTitle ? ` · ${t("home.progress.nextStep", { stepTitle: tawafNextTitle })}` : ""}`
    : t("home.progress.tawaf", { n: tawaf });
  const saiSentence = saiDone
    ? `${t("home.progress.sai.done")}${saiNextTitle ? ` · ${t("home.progress.nextStep", { stepTitle: saiNextTitle })}` : ""}`
    : t("home.progress.sai", { n: sai });

  return (
    <section
      data-testid="progress-card"
      className={cn(
        "relative overflow-hidden rounded-lg border border-hairline-gold bg-brand text-brand-ink shadow-brand",
        className,
      )}
    >
      <div className="relative p-5 pb-2 sm:p-6 sm:pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-caption font-strong uppercase tracking-label text-brand-ink-muted">{t("app.tagline")}</p>
            <p className="mt-2 text-h2 text-balance text-brand-ink">{t("home.greeting")}</p>
          </div>
          <span
            aria-hidden
            lang="ar"
            dir="rtl"
            className="arabic mt-1 hidden max-w-[7.5rem] shrink-0 text-end text-caption leading-[1.9] text-brand-ink-muted sm:block"
          >
            لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ
          </span>
        </div>
      </div>

      {/* The courtyard: a fixed-height room, fading into the panel so the rows below stay solid. */}
      <div aria-hidden="true" className="relative h-36 sm:h-40">
        <SanctuaryScene preset="kaaba" quality="hero" progress={percent / 100} />
        <div className="scene-fade absolute inset-x-0 bottom-0 h-16" />
      </div>

      <div className="relative flex items-center gap-4 px-5 pb-5 pt-1 sm:px-6 sm:pb-6">
        <div aria-hidden className="relative grid size-[4.75rem] shrink-0 place-items-center">
          <svg viewBox="0 0 72 72" className="size-full -rotate-90">
            <circle cx="36" cy="36" r={RING_R} fill="none" stroke="currentColor" strokeWidth="6" className="text-brand-line" />
            <circle
              cx="36"
              cy="36"
              r={RING_R}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${RING_C}`}
              className="text-lamp transition-[stroke-dasharray] duration-slow ease-out"
            />
          </svg>
          <span className="absolute text-label font-strong tnum text-brand-ink">{percent}%</span>
        </div>

        {none ? (
          <p className="min-w-0 text-body text-brand-ink-soft">{t("home.progress.none")}</p>
        ) : (
          <div className="min-w-0">
            <p className="text-h3 tnum text-brand-ink">{t("home.progress.percent", { p: percent })}</p>
            <ul className="mt-1.5 space-y-0.5 text-caption text-brand-ink-muted">
              <li>{tawafSentence}</li>
              <li>{saiSentence}</li>
              <li>{t("home.progress.steps", { n: stepsDone })}</li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
