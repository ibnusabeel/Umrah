"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, ExternalLink, MapPin } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { IllustrationFrame } from "@/components/content/IllustrationFrame";
import { Button } from "@/components/ui/button";
import { ArabicText } from "@/components/dua/ArabicText";
import { DuaBookmarkButton } from "@/components/dua/DuaBookmarkButton";
import { MeaningBlock } from "@/components/dua/MeaningBlock";
import { PLACES_SCROLL_KEY, markScrollRestore } from "@/components/places/useScrollRestore";
import {
  duaTitle,
  duaTranslation,
  pendingLangNameKey,
  placeDoHere,
  placeGuidance,
  placeName,
  toContentLang,
} from "@/lib/content";
import { duasById, placesById } from "@/lib/data";
import { routes } from "@/lib/routes";
import { PLACE_LABEL, openPlaceMap, placeArabicName } from "@/components/places/PlaceCard";

/**
 * S-13 place detail (T-033; SPEC US-7 AC 2–5 + edge cases; DESIGN rev9 S-13).
 *
 * - What to do here (prose list) and what to read here (inline C-12 du'a block when one exists).
 * - Mapping is data-driven: Black Stone → dua-black-stone, Maqam → dua-maqam, Safa → dua-safa,
 *   Marwa → dua-sai (labelled ดุอาขณะสะแอ), Rawdah → no du'a.
 * - Rawdah renders guidance + a Q&A link and NO audio surface at all — never an empty du'a card.
 * - D-012 (v2.1): the linked du'a renders no audio surface — the per-record gap notice is gone.
 * - Back arms S-12 scroll restoration for this return only (B-025).
 */
export function PlaceDetail({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();

  const place = placesById.get(id);

  if (!place) {
    return (
      <ErrorState
        title={t("place.error")}
        body={t("sys.error.body")}
        home={{ label: t("sys.error.home"), href: routes.places }}
      />
    );
  }

  const contentLang = toContentLang(lang);
  const pendingKey = pendingLangNameKey(contentLang);
  const arabicName = placeArabicName(place);
  const name = lang === "ar" ? { value: arabicName, pending: false } : placeName(place, contentLang);
  const doHere = placeDoHere(place, contentLang);
  const guidance = placeGuidance(place, contentLang);
  const dua = place.duaRef ? duasById.get(place.duaRef) : undefined;
  const translation = dua ? duaTranslation(dua, contentLang) : undefined;
  const duaTitleValue = dua ? duaTitle(dua, contentLang) : undefined;
  const duaHeading =
    place.duaLabelKey === "dua.fromPlace.marwa"
      ? t("dua.fromPlace.marwa")
      : (duaTitleValue?.value ?? "");

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar
        title={name.value}
        back
        onBack={() => {
          markScrollRestore(PLACES_SCROLL_KEY);
          router.push(routes.places);
        }}
      />

      <IllustrationFrame
        src={place.illustration}
        altKey={PLACE_LABEL[place.id]}
        fallbackIcon={MapPin}
        fallbackLabelKey="place.image.fallback"
      />

      {place.mapUrl || lang !== "ar" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {place.mapUrl ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="place-map-button"
              aria-label={t("place.map.aria", { place: name.value })}
              onClick={() => openPlaceMap(place.mapUrl!)}
              className="gap-2 px-4"
            >
              <MapPin aria-hidden className="size-4 shrink-0 text-primary" />
              <span>{t("place.map.open")}</span>
              <ExternalLink aria-hidden className="size-4 shrink-0 text-text-muted rtl:-scale-x-100" />
            </Button>
          ) : null}
          {lang !== "ar" ? (
            <p lang="ar" dir="rtl" className="arabic ms-auto text-bodysm text-text-muted">
              {arabicName}
            </p>
          ) : null}
        </div>
      ) : null}

      <section aria-labelledby="place-do-here" className="flex flex-col gap-2">
        <h2 id="place-do-here" className="text-h3 text-text">
          {t("place.doHere")}
        </h2>
        <ul data-testid="place-do-here" className="flex max-w-prose list-disc flex-col gap-2 ps-5 text-body text-text">
          {doHere.value.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
        <p className="max-w-prose text-bodysm text-text-muted">{guidance.value}</p>
        {pendingKey && (name.pending || doHere.pending || guidance.pending) ? (
          <p className="text-caption text-text-muted">
            {t("sys.content.pending", { lang: t(pendingKey) })}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="place-read-here" className="flex flex-col gap-3">
        <h2 id="place-read-here" className="text-h3 text-text">
          {t("place.readHere")}
        </h2>

        {dua ? (
          <div data-testid="place-dua" className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {duaHeading ? <h3 className="text-label font-strong text-text">{duaHeading}</h3> : <span />}
              <DuaBookmarkButton duaId={dua.id} duaTitle={duaHeading || (duaTitleValue?.value ?? dua.id)} />
            </div>
            <div className="rounded-md bg-surface-tint p-4">
              <ArabicText size="detail">{dua.arabic}</ArabicText>
            </div>
            {translation ? (
              <MeaningBlock label={t("dua.meaning")} text={translation.value} textLang={lang} />
            ) : null}
            {pendingKey && (duaTitleValue?.pending || translation?.pending) ? (
              <p className="text-caption text-text-muted">
                {t("sys.content.pending", { lang: t(pendingKey) })}
              </p>
            ) : null}
            {/* No audio slot in v2.1: absent clip = nothing to say (D-012). */}
          </div>
        ) : (
          <div data-testid="place-no-dua" className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card">
            <p className="max-w-prose text-body text-text">{t("place.noDua")}</p>
            {place.noDuaQaRef ? (
              <Link
                href={routes.qa({ cat: place.noDuaQaRef })}
                className="inline-flex min-h-touch items-center gap-1 text-label text-primary underline underline-offset-2"
              >
                <span>{t("place.noDua.link")}</span>
                {lang === "ar" ? <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" /> : null}
              </Link>
            ) : null}
          </div>
        )}

        {pendingKey && !dua && name.pending ? (
          <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
        ) : null}
      </section>
    </div>
  );
}
