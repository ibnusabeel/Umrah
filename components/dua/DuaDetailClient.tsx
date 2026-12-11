"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { AudioGapNote } from "@/components/content/AudioGapNote";
import { ArabicText } from "@/components/dua/ArabicText";
import { DuaBookmarkButton } from "@/components/dua/DuaBookmarkButton";
import { MeaningBlock } from "@/components/dua/MeaningBlock";
import { duaTitle, duaTranslation, pendingLangNameKey, toContentLang } from "@/lib/content";
import { duasById } from "@/lib/data";
import { routes } from "@/lib/routes";

/**
 * S-6b Du'a detail (T-024; SPEC US-4 AC 2, 6, 8; DESIGN rev11).
 *
 * - Arabic block is full width, Scheherazade New (D-012), RTL, on the primary tint, and is NEVER
 *   hidden in any UI language.
 * - v2: Arabic + meaning only. The transliteration segment control is gone (the reader recites from
 *   the Arabic), so there is no tab state and nothing to hide behind a tap.
 * - `?from=step:N` turns the back control into `guide.dua.backToStep` → `/guide/?step=N`.
 * - Missing EN/AR content falls back to Thai with `sys.content.pending`, never a blank block.
 * - v2.1: the per-record audio slot renders NOTHING when the clip is absent — the repeated
 *   "no recording for this du'a" sentence is gone (the screen-level C-31 notice on the Guide and
 *   the Du'a screen is the one place that states the limitation). No play control, no duration.
 */
export type DuaDetailClientProps = { id: string; fromStep: number | null };

export function DuaDetailClient({ id, fromStep }: DuaDetailClientProps) {
  const { t, lang } = useI18n();
  const dua = duasById.get(id);

  if (!dua) {
    return (
      <div className="pt-2">
        <AppBar titleKey="dua.title" back backHref={routes.dua} />
        <ErrorState
          title={t("sys.error.title")}
          body={t("sys.error.body")}
          home={{ label: t("sys.error.home"), href: routes.dua }}
        />
      </div>
    );
  }

  const contentLang = toContentLang(lang);
  const title = duaTitle(dua, contentLang);
  const translation = duaTranslation(dua, contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const backHref = fromStep ? routes.guide(fromStep) : routes.dua;
  const backLabel = fromStep ? t("guide.dua.backToStep", { n: fromStep }) : t("action.back");

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar
        title={title.value}
        back
        backLabel={backLabel}
        backHref={backHref}
        right={<DuaBookmarkButton duaId={dua.id} duaTitle={title.value} variant="icon" />}
      />

      {title.pending && pendingKey ? (
        <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
      ) : null}

      {/* The Arabic is the page: a tall, softly-lit reading panel with a gold hairline rule that
          separates the scripture from the commentary below. The arabic-detail type step carries the
          leading the script needs, so the panel never constrains its height. */}
      <div className="relative overflow-hidden rounded-lg border border-line bg-primary-soft px-5 py-7 shadow-card">
        <span aria-hidden className="absolute inset-x-5 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--c-gold),transparent)] opacity-70" />
        <ArabicText size="detail">{dua.arabic}</ArabicText>
      </div>

      <div data-testid="dua-meaning" className="flex flex-col gap-1 border-s-2 border-gold ps-4">
        <MeaningBlock label={t("dua.meaning")} text={translation.value} textLang={lang} />
        {translation.pending && pendingKey ? (
          <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
        ) : null}
      </div>

      {/* No audio slot in v2.1: absent clip = nothing to say here (D-012). */}
      {dua.audioRef !== null ? <AudioGapNote variant="record" audioRef={dua.audioRef} density="detail" /> : null}

      <p className="text-caption text-text-muted">{t("dua.source", { source: dua.sourceRef })}</p>
    </div>
  );
}
