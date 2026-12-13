"use client";

import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { StepBadge } from "@/components/guide/StepBadge";
import { ArabicText } from "@/components/dua/ArabicText";
import { DuaBookmarkButton } from "@/components/dua/DuaBookmarkButton";
import { MeaningBlock } from "@/components/dua/MeaningBlock";
import { TermText } from "@/components/terms/TermText";
import { duaTitle, duaTranslation, duaTransliteration, pendingLangNameKey, stepCaution, stepSummary, stepTitle, toContentLang } from "@/lib/content";
import { duasById } from "@/lib/data";
import type { Step } from "@/lib/schemas";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type StepCardProps = {
  step: Step;
  total?: number;
  done: boolean;
  onToggleDone: () => void;
  rulesLink?: boolean;
  className?: string;
};

/**
 * One step of the walkthrough — the screen a pilgrim reads while standing in the haram.
 *
 * v3 (Noor): flat sanctuary sheet — printed paper surface, 1px coloured edge, hard offset shelf
 * shadow. The header band carries the badge and the "n/8" counter on a tinted strip; the recite
 * block sits on a flat reading well so the Arabic is unmistakably the object of attention.
 */
export function StepCard({ step, total = 8, done, onToggleDone, rulesLink = step.rulesLink, className }: StepCardProps) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = stepTitle(step, contentLang);
  const summary = stepSummary(step, contentLang);
  const caution = stepCaution(step, contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const recite = step.reciteRefs.map((id) => duasById.get(id)).filter((dua) => dua !== undefined);
  const headingId = `guide-step-${step.stepNo}-title`;

  return (
    <section
      data-testid="step-card"
      data-step={step.stepNo}
      aria-labelledby={headingId}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-lg border bg-surface shadow-raised",
        done ? "border-primary" : "border-line",
        className,
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-2 px-5 py-3",
          done ? "bg-primary-soft" : "bg-surface-tint",
        )}
      >
        <StepBadge kind={step.badge} />
        <span className="text-caption font-strong text-text-muted tnum">
          {step.stepNo}/{total}
        </span>
      </div>

      <div data-testid="step-body" className="mt-0 flex-1 px-5 pb-1">
        <h2 id={headingId} className="mt-3 text-h2 text-balance text-text">
          <TermText text={title.value} as="heading" />
        </h2>
        {title.pending && pendingKey ? (
          <p className="mt-1 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
        ) : null}

        {step.badge === "caution" && caution.value ? (
          <p className="mt-3 rounded-sm bg-gold-soft px-3 py-2 text-bodysm text-gold-ink">{caution.value}</p>
        ) : null}

        <p data-testid="step-summary" className="mt-2 text-body text-text-muted">
          <TermText text={summary.value} />
        </p>

        <div className="mt-4 border-t border-line pt-4">
          <h3 className="text-caption font-strong uppercase tracking-label text-text-muted">{t("guide.reciteHeading")}</h3>

          {recite.length === 0 ? (
            <p className="mt-2 text-body text-text-muted">{t("guide.empty.recite")}</p>
          ) : (
            <div className="mt-3 flex flex-col gap-6">
              {recite.map((dua) => {
                const translation = duaTranslation(dua, contentLang);
                return (
                  <article key={dua.id} data-testid="recite-item" data-dua={dua.id}>
                    <p className="text-label font-strong text-text">
                      <TermText text={duaTitle(dua, contentLang).value} />
                    </p>
                    <div className="mt-2 rounded-md border border-line bg-surface-tint px-4 py-4">
                      <ArabicText>{dua.arabic}</ArabicText>
                      {duaTransliteration(dua) ? (
                        <>
                          <h4 className="mt-3 border-t border-line/60 pt-3 text-caption font-strong uppercase tracking-label text-text-muted">
                            {t("dua.transliteration")}
                          </h4>
                          <p lang="th" className="mt-1 max-w-[var(--measure-body)] text-bodysm text-text-soft text-pretty">
                            {duaTransliteration(dua)}
                          </p>
                        </>
                      ) : null}
                    </div>
                    <MeaningBlock className="mt-2" label={t("dua.meaning")} text={translation.value} textLang={lang} />
                    {translation.pending && pendingKey ? (
                      <p className="mt-1 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      {/* No audio gap in v2.1 (D-012): the step screen states the limitation once. */}
                      <Link
                        href={routes.duaLibrary(dua.id, step.stepNo)}
                        className="inline-flex min-h-touch items-center gap-1 text-bodysm font-strong text-primary underline underline-offset-2"
                      >
                        {t("guide.dua.openFull")}
                        <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
                      </Link>
                      <DuaBookmarkButton duaId={dua.id} duaTitle={duaTitle(dua, contentLang).value} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {rulesLink ? (
            <Link
              href={routes.rules}
              className="mt-4 inline-flex min-h-touch items-center rounded-full border border-line bg-gold-soft px-4 text-bodysm font-strong text-gold-ink transition-[background-color,transform] duration-fast hover:-translate-y-px hover:bg-surface-tint motion-reduce:transform-none"
            >
              {t("guide.rules.link")}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="shrink-0 border-t border-line px-5 py-3">
        <button
          type="button"
          onClick={onToggleDone}
          aria-pressed={done}
          aria-label={t("guide.done.aria", { n: step.stepNo })}
          data-testid="step-done"
          style={{ scrollMarginBottom: "calc(var(--nav-bar-h) + var(--safe-bottom) + 8rem)" }}
          className={cn(
            "inline-flex min-h-primary w-full items-center justify-center gap-2 rounded-full border px-4 text-label font-strong transition-[transform,background-color,box-shadow] duration-fast motion-reduce:transform-none",
            done
              ? "border-primary bg-primary text-primary-foreground shadow-shelf"
              : "border-border bg-surface text-primary-ink shadow-card hover:bg-primary-soft active:translate-y-[2px] active:shadow-none",
          )}
        >
          <Check aria-hidden className={cn("size-5", !done && "opacity-45")} />
          <span>{done ? t("guide.done.toggle.on") : t("guide.done.toggle")}</span>
        </button>
      </div>
    </section>
  );
}
