"use client";

import { Check } from "lucide-react";
import { useAudio } from "@/components/audio/AudioProvider";
import { AudioButton } from "@/components/content/AudioButton";
import { ArabicText } from "@/components/dua/ArabicText";
import { MeaningBlock } from "@/components/dua/MeaningBlock";
import { useI18n } from "@/components/system/I18nProvider";
import { getClip } from "@/lib/audio";
import { adhkarTitle, adhkarTransliteration, adhkarTranslation, toContentLang } from "@/lib/content";
import type { AdhkarItem } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { selectIsRead, useAdhkarStore, type AdhkarPeriodKey } from "@/stores/adhkar";

/**
 * One dhikr, in the order the reader needs it: Arabic first, then the Thai reading aid, then the
 * meaning, the repeat count and the source.
 *
 * - The transliteration is invariant Thai (transliterationTH); it is a pronunciation aid, never
 *   the text itself — the reading-aid caveat lives once at screen level, not on every card.
 * - The read toggle writes to ub.adhkar.v1 only. It is an honour-system checklist, not a
 *   score: the card never claims the dhikr was accepted, just that the reader marked it.
 * - Audio renders only when the manifest actually carries a cleared clip; with none, the card
 *   stays silent and the screen states the gap once instead of showing a dead control.
 */
export type AdhkarCardProps = {
  item: AdhkarItem;
  index: number;
  period: AdhkarPeriodKey;
};

export function AdhkarCard({ item, index, period }: AdhkarCardProps) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = adhkarTitle(item, contentLang);
  const translation = adhkarTranslation(item, contentLang);
  const read = useAdhkarStore(selectIsRead(period, item.id));
  const toggle = useAdhkarStore((state) => state.toggle);
  const audio = useAudio();
  const clip = getClip(item.audioRef);
  const ariaLabel = read
    ? t("adhkar.unread.aria", { title: title.value })
    : t("adhkar.read.aria", { title: title.value });

  return (
    <article
      data-testid={"adhkar-card-" + item.id}
      className={cn(
        "flex flex-col gap-3 rounded-lg border bg-surface p-4 shadow-card transition-colors duration-base",
        read ? "border-primary/50" : "border-line",
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <span
            aria-hidden
            className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft px-2 text-caption font-strong text-primary-ink"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <h3 className="text-label text-text">{title.value}</h3>
            <p className="mt-0.5 text-caption text-text-muted">{t("adhkar.repeat", { n: item.repeat })}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggle(period, item.id)}
          aria-pressed={read}
          aria-label={ariaLabel}
          data-testid={"adhkar-read-" + item.id}
          className={cn(
            "inline-flex min-h-touch shrink-0 items-center gap-1.5 rounded-full border px-3 text-caption font-strong",
            "transition-[background-color,border-color,color,translate] duration-fast active:translate-y-px motion-reduce:translate-y-0",
            read
              ? "border-primary bg-primary-soft text-primary-ink"
              : "border-line bg-surface text-text-soft hover:bg-surface-tint hover:text-text",
          )}
        >
          <Check aria-hidden className={cn("size-4", read && "stroke-[3]")} />
          <span>{read ? t("adhkar.read") : t("adhkar.mark")}</span>
        </button>
      </header>

      <div className="rounded-md border border-line bg-surface-tint p-3">
        <ArabicText size="card">{item.arabic}</ArabicText>
      </div>

      <div className="flex flex-col gap-1">
        <h4 className="text-caption font-strong uppercase tracking-label text-text-muted">
          {t("adhkar.transliteration")}
        </h4>
        <p lang="th" className="max-w-[var(--measure-body)] text-body text-text text-pretty">
          {adhkarTransliteration(item)}
        </p>
      </div>

      <div className="border-s-2 border-gold ps-4">
        <MeaningBlock label={t("adhkar.meaning")} text={translation.value} textLang={lang} />
      </div>

      {clip ? (
        <AudioButton
          src={clip.src}
          state={audio.statusFor(clip.id)}
          onPlay={() => audio.play(clip.id, clip.src)}
          onPause={audio.pause}
          className="w-fit"
        />
      ) : null}

      <p className="text-caption text-text-muted">{t("adhkar.source", { source: item.sourceRef })}</p>
    </article>
  );
}
