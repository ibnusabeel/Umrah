"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, VolumeX } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { SceneBanner } from "@/components/ui/SceneBanner";
import { AdhkarCard } from "@/components/adhkar/AdhkarCard";
import { getClip } from "@/lib/audio";
import { adhkarTitle, adhkarTranslation, pendingLangNameKey, toContentLang } from "@/lib/content";
import { adhkar, adhkarByPeriod } from "@/lib/data";
import { routes } from "@/lib/routes";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useAdhkarStore, type AdhkarPeriodKey } from "@/stores/adhkar";

const PERIODS: AdhkarPeriodKey[] = ["morning", "evening"];

const introOf = (lang: "TH" | "EN" | "AR") => {
  const localized = lang === "EN" ? adhkar.introEN : lang === "AR" ? adhkar.introAR : adhkar.introTH;
  return localized ? { value: localized, pending: false } : { value: adhkar.introTH, pending: lang !== "TH" };
};

/**
 * S-adhkar — morning and evening dhikr, one list per period, with a Thai reading aid.
 *
 * Two things this screen deliberately does NOT do:
 *  - It does not hide the Arabic behind the reading aid. Arabic is primary; the Thai line is
 *    labelled as an aid and carries the "the reward is in the Arabic" caveat once.
 *  - It does not fake audio. A play control appears only when the manifest has a cleared clip for
 *    that record (D-010); with no clips it says so once and points at the reading aid.
 *
 * The checklist is a local habit tracker (ub.adhkar.v1), keyed to the reader's own calendar day,
 * so a new day starts empty without any server call.
 */
export function AdhkarScreen() {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const [period, setPeriod] = useState<AdhkarPeriodKey>("morning");
  const hydrated = useAdhkarStore((state) => state.hydrated);
  const ensureToday = useAdhkarStore((state) => state.ensureToday);
  const resetPeriod = useAdhkarStore((state) => state.resetPeriod);
  const doneIds = useAdhkarStore((state) => state.done[period]);
  const tabRefs = useRef<Partial<Record<AdhkarPeriodKey, HTMLButtonElement | null>>>({});

  const items = useMemo(() => adhkarByPeriod(period), [period]);
  const itemIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);
  const done = doneIds.filter((id) => itemIds.has(id)).length;
  const total = items.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  const intro = introOf(contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const anyPending =
    intro.pending ||
    items.some(
      (item) => adhkarTitle(item, contentLang).pending || adhkarTranslation(item, contentLang).pending,
    );
  const anyAudio = items.some((item) => getClip(item.audioRef) !== null);

  // Wait for rehydration before rolling the day over, so a checklist saved this morning is not
  // wiped by the empty pre-hydration state.
  useEffect(() => {
    if (hydrated) ensureToday();
  }, [hydrated, ensureToday]);

  const onTabKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const next: AdhkarPeriodKey = period === "morning" ? "evening" : "morning";
      setPeriod(next);
      requestAnimationFrame(() => tabRefs.current[next]?.focus());
    },
    [period],
  );

  return (
    <div className="flex flex-col gap-5 pt-2">
      <AppBar titleKey="adhkar.title" back backHref={routes.home} />

      <SceneBanner preset="lantern" arabic="أَذْكَار">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.adhkar")}</p>
      </SceneBanner>

      <p data-testid="adhkar-intro" className="max-w-prose text-reading text-text">
        {intro.value}
      </p>

      <section aria-labelledby="adhkar-list" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="adhkar-list"
            className="text-caption font-strong uppercase tracking-label text-text-muted"
          >
            {t("adhkar.title")}
          </h2>
          <span className="rounded-full border border-line bg-gold-soft px-3 py-1 text-caption text-text">
            {t("adhkar.count", { n: total })}
          </span>
        </div>

        <div
          role="tablist"
          aria-label={t("adhkar.period.switchAria")}
          className="grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1"
        >
          {PERIODS.map((key) => {
            const selected = key === period;
            return (
              <button
                key={key}
                ref={(node) => {
                  tabRefs.current[key] = node;
                }}
                type="button"
                role="tab"
                id={"adhkar-tab-" + key}
                aria-selected={selected}
                aria-controls="adhkar-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setPeriod(key)}
                onKeyDown={onTabKeyDown}
                className={cn(
                  "min-h-touch rounded-full px-3 text-label font-strong transition-[background-color,color] duration-fast",
                  selected
                    ? "bg-primary text-primary-foreground shadow-card"
                    : "text-text-soft hover:bg-surface-tint hover:text-text",
                )}
              >
                {t(("adhkar.period." + key) as TranslateKey)}
              </button>
            );
          })}
        </div>

        <p className="text-caption text-text-muted">
          {t(("adhkar.period." + period + ".window") as TranslateKey)}
        </p>

        {!anyAudio ? (
          <p
            role="note"
            data-testid="adhkar-audio-note"
            className="flex items-start gap-2 rounded-md border border-line bg-surface-tint p-3 text-bodysm text-text-muted"
          >
            <VolumeX aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>{t("adhkar.audio.note")}</span>
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <p
              data-testid="adhkar-progress"
              role="status"
              aria-label={t("adhkar.progress.aria", { done, total })}
              className="text-bodysm font-strong text-text"
            >
              {t("adhkar.progress", { done, total })}
            </p>
            {done > 0 ? (
              <button
                type="button"
                onClick={() => resetPeriod(period)}
                aria-label={t("adhkar.reset.aria", {
                  period: t(("adhkar.period." + period) as TranslateKey),
                })}
                className="inline-flex min-h-touch items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-caption font-strong text-text-soft transition-colors duration-fast hover:bg-surface-tint hover:text-text"
              >
                <RotateCcw aria-hidden className="size-3.5" />
                {t("adhkar.reset")}
              </button>
            ) : null}
          </div>
          <div
            aria-hidden
            className="h-2 overflow-hidden rounded-full border border-line bg-surface-tint"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-base"
              style={{ width: percent + "%" }}
            />
          </div>
        </div>

        <div
          role="tabpanel"
          id="adhkar-panel"
          aria-labelledby={"adhkar-tab-" + period}
          tabIndex={0}
          className="mt-1 rounded-lg outline-offset-4"
        >
          <ol className="flex flex-col gap-4">
            {items.map((item, index) => (
              <li key={item.id}>
                <AdhkarCard item={item} index={index} period={period} />
              </li>
            ))}
          </ol>
        </div>
      </section>

      <p className="text-caption text-text-muted">{t("adhkar.transliteration.note")}</p>

      {anyPending && pendingKey ? (
        <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
      ) : null}
    </div>
  );
}
