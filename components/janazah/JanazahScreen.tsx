"use client";

import { Megaphone, Quote } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ArabicText } from "@/components/dua/ArabicText";
import { JanazahFigure, type JanazahFigureKind } from "@/components/janazah/JanazahFigure";
import {
  announcementLiteral,
  announcementUsage,
  janazahVirtueBody,
  janazahVirtueTitle,
  janazahStepBody,
  janazahStepNote,
  janazahStepTitle,
  pendingLangNameKey,
  toContentLang,
  type ContentLang,
} from "@/lib/content";
import { janazah, janazahAnnouncements, janazahSteps, janazahVirtues } from "@/lib/data";
import { routes } from "@/lib/routes";
import type { TranslateKey } from "@/lib/i18n";
import { SceneBanner } from "@/components/ui/SceneBanner";

/**
 * S-25 — the funeral prayer, step by step, and the words a mosque uses to announce it.
 *
 * Two requirements shape this screen:
 *  - "พร้อมรูป" — every step carries an abstract diagram (JanazahFigure). No faces, no photographs:
 *    the drawing explains the posture, it does not depict a funeral.
 *  - The announcement vocabulary is a *hearing aid*, not a ruling. Names are ordered by how often
 *    they are heard and each one says literally what it means, so a listener can match a sound to
 *    the same prayer instead of wondering whether a different prayer was announced.
 *
 * Everything is bundled JSON, so the page works offline like the rest of the app.
 */
const KIND_KEY: Record<string, TranslateKey> = {
  common: "janazah.kind.common",
  formal: "janazah.kind.formal",
  colloquial: "janazah.kind.colloquial",
  arabic: "janazah.kind.arabic",
  malay: "janazah.kind.malay",
};

const FIGURE_KEY: Record<JanazahFigureKind, TranslateKey> = {
  rows: "janazah.figure.rows",
  takbir: "janazah.figure.takbir",
  folded: "janazah.figure.folded",
  salam: "janazah.figure.salam",
};

const introOf = (lang: ContentLang): { value: string; pending: boolean } => {
  const localized = lang === "EN" ? janazah.introEN : lang === "AR" ? janazah.introAR : janazah.introTH;
  return localized ? { value: localized, pending: false } : { value: janazah.introTH, pending: lang !== "TH" };
};

export function JanazahScreen() {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const intro = introOf(contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const anyPending =
    intro.pending || janazahSteps.some((step) => janazahStepTitle(step, contentLang).pending || janazahStepBody(step, contentLang).pending);

  return (
    <div className="flex flex-col gap-5 pt-2">
      <AppBar titleKey="janazah.title" back backHref={routes.settings} />

      <SceneBanner preset="lantern" arabic="جَنَازَة">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.janazah")}</p>
      </SceneBanner>

      <p data-testid="janazah-intro" className="max-w-prose text-reading text-text">
        {intro.value}
      </p>

      <section aria-labelledby="janazah-steps" className="flex flex-col gap-3">
        <h2
          id="janazah-steps"
          className="text-caption font-strong uppercase tracking-label text-text-muted"
        >
          {t("janazah.steps.title")}
        </h2>

        <ol data-testid="janazah-steps" className="flex flex-col gap-4">
          {janazahSteps.map((step) => {
            const title = janazahStepTitle(step, contentLang);
            const body = janazahStepBody(step, contentLang);
            const note = janazahStepNote(step, contentLang);
            return (
              <li key={step.id}>
                <article
                  data-testid={`janazah-step-${step.id}`}
                  className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card"
                >
                  <header className="flex items-baseline gap-2">
                    <span className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft px-2 text-caption font-strong text-primary-ink">
                      {step.order}
                    </span>
                    <h3 className="min-w-0 text-label text-text">{title.value}</h3>
                  </header>

                  <figure className="flex flex-col gap-2">
                    <JanazahFigure kind={step.figure} />
                    <figcaption className="text-caption text-text-muted">{t(FIGURE_KEY[step.figure])}</figcaption>
                  </figure>

                  <div className="flex max-w-prose flex-col gap-2.5">
                    {body.value.map((paragraph, index) => (
                      <p key={index} className="text-bodysm text-text">
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  {step.arabic ? (
                    <div className="rounded-md border border-line bg-surface-tint p-3">
                      <p className="text-caption uppercase tracking-label text-text-muted">{t("janazah.recite")}</p>
                      <ArabicText size="detail" className="mt-1">{step.arabic}</ArabicText>
                      {step.arabicTH ? (
                        <p className="mt-2 text-bodysm text-text-soft">
                          <span className="text-text-muted">{t("janazah.recite.meaning")}: </span>
                          {step.arabicTH}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {note.value ? (
                    <p className="border-s-2 border-gold/60 ps-3 text-bodysm text-text-soft">
                      <span className="font-strong text-text-muted">{t("janazah.step.note")}: </span>
                      {note.value}
                    </p>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="janazah-announce" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2
            id="janazah-announce"
            className="text-caption font-strong uppercase tracking-label text-text-muted"
          >
            {t("janazah.announce.title")}
          </h2>
          <p className="max-w-prose text-bodysm text-text-soft">{t("janazah.announce.body")}</p>
        </div>

        <p className="w-fit rounded-full border border-line bg-gold-soft px-3 py-1 text-caption text-text">
          <Megaphone aria-hidden className="me-1 inline size-3.5 align-[-2px]" />
          {t("janazah.announce.count", { n: janazahAnnouncements.length })}
        </p>

        <ul data-testid="janazah-announcements" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {janazahAnnouncements.map((item) => {
            const literal = announcementLiteral(item, contentLang);
            const usage = announcementUsage(item, contentLang);
            return (
              <li
                key={item.id}
                data-testid={`janazah-announcement-${item.id}`}
                className="flex flex-col gap-2 rounded-lg border border-line/70 bg-surface/80 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  {/* The requested case label and Thai pronunciation stay readable separately. */}
                  <p dir="auto" className="min-w-0 text-label font-strong text-text">
                    {item.phraseTH.split(": ")[0]}
                  </p>
                  <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-caption text-primary-ink">
                    {item.kind === "arabic" ? t("janazah.kind.arabic") : t(KIND_KEY[item.kind] ?? "janazah.kind.common")}
                  </span>
                </div>
                <p className="text-bodysm font-strong text-text-soft">
                  {item.phraseTH.split(": ")[1] ?? item.phraseEN}
                </p>
                {item.phraseAR ? (
                  <p dir="rtl" lang="ar" className="arabic text-arabic-card text-primary-ink">
                    {item.phraseAR}
                  </p>
                ) : null}
                <p className="text-bodysm text-text-soft">
                  <span className="text-text-muted">{t("janazah.announce.literal")}: </span>
                  {literal.value}
                </p>
                <p className="text-bodysm text-text-soft">
                  <span className="text-text-muted">{t("janazah.announce.usage")}: </span>
                  {usage.value}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="janazah-virtues" className="flex flex-col gap-3">
        <h2
          id="janazah-virtues"
          className="text-caption font-strong uppercase tracking-label text-text-muted"
        >
          {t("janazah.virtues.title")}
        </h2>
        <ul className="flex flex-col gap-3">
          {janazahVirtues.map((virtue) => {
            const title = janazahVirtueTitle(virtue, contentLang);
            const body = janazahVirtueBody(virtue, contentLang);
            return (
              <li
                key={virtue.id}
                data-testid={`janazah-virtue-${virtue.id}`}
                className="rounded-lg border border-line bg-surface-tint p-4"
              >
                <h3 className="flex items-center gap-1.5 text-label font-strong text-text">
                  <Quote aria-hidden className="size-3.5 shrink-0 text-gold" />
                  {title.value}
                </h3>
                <p className="mt-1.5 max-w-prose text-bodysm text-text-soft">{body.value}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {anyPending && pendingKey ? (
        <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
      ) : null}

    </div>
  );
}