"use client";

import Link from "next/link";
import { ArrowUpRight, ExternalLink, MapPin } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { IllustrationFrame } from "@/components/content/IllustrationFrame";
import { pendingLangNameKey, placeName, placeTeaser, toContentLang } from "@/lib/content";
import { dictionaries, type TranslateKey } from "@/lib/i18n";
import type { Place } from "@/lib/schemas";
import type { PlaceId } from "@/lib/schema-primitives";
import { routes } from "@/lib/routes";

export const PLACE_LABEL: Record<PlaceId, TranslateKey> = {
  "place-black-stone": "places.blackStone",
  "place-maqam": "places.maqam",
  "place-safa": "places.safa",
  "place-marwa": "places.marwa",
  "place-rawdah": "places.rawdah",
  "place-kaaba": "places.kaaba",
  "place-rukn-yamani": "places.ruknYamani",
  "place-zamzam": "places.zamzam",
  "place-masjid-haram": "places.masjidHaram",
  "place-baqi": "places.baqi",
};

export function placeArabicName(place: Place): string {
  return place.nameAR ?? dictionaries.ar[PLACE_LABEL[place.id]];
}

export function openPlaceMap(mapUrl: string): void {
  if (typeof window === "undefined") return;
  window.open(mapUrl, "_blank", "noopener,noreferrer");
}

export function PlaceCard({ place }: { place: Place }) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const arabicName = placeArabicName(place);
  const name = lang === "ar" ? { value: arabicName, pending: false } : placeName(place, contentLang);
  const teaser = placeTeaser(place, contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const pending = name.pending || teaser.pending;

  return (
    <article
      data-testid="place-card"
      data-place={place.id}
      className="group flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-card card-lift"
    >
      <Link href={routes.place(place.id)} className="flex flex-1 items-stretch gap-4 p-3.5">
        <IllustrationFrame
          src={place.illustration}
          altKey={PLACE_LABEL[place.id]}
          aspect="1 / 1"
          fallbackIcon={MapPin}
          fallbackLabelKey="place.image.fallback"
          className="w-[5.5rem] shrink-0 self-center"
        />
        <div className="flex min-w-0 flex-1 items-start gap-2 py-1">
          <div className="min-w-0 flex-1">
            <h3 className="text-balance text-label font-strong text-text">{name.value}</h3>
            {lang !== "ar" ? (
              <p lang="ar" dir="rtl" className="arabic mt-1 text-[1.125rem] leading-[1.9] text-primary-ink">{arabicName}</p>
            ) : null}
            <p className="mt-1 line-clamp-2 text-bodysm text-text-soft">{teaser.value}</p>
            {pending && pendingKey ? (
              <p className="mt-1 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
            ) : null}
          </div>
          <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 text-text-muted transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </div>
      </Link>
      {place.mapUrl ? (
        <div className="border-t border-line bg-surface-tint/45 px-3.5 py-1">
          <button
            type="button"
            data-testid="place-card-map"
            aria-label={t("place.map.aria", { place: name.value })}
            onClick={() => openPlaceMap(place.mapUrl!)}
            className="inline-flex min-h-touch w-full items-center justify-between gap-2 rounded-sm px-1.5 text-bodysm font-strong text-primary-ink transition-colors duration-fast hover:text-primary"
          >
            <span className="inline-flex items-center gap-2">
              <MapPin aria-hidden className="size-4 shrink-0 text-primary" />
              <span>{t("place.map.open")}</span>
            </span>
            <ExternalLink aria-hidden className="size-4 shrink-0 text-text-muted rtl:-scale-x-100" />
          </button>
        </div>
      ) : null}
    </article>
  );
}
