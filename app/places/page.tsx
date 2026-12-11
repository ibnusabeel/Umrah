"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { PlaceCard } from "@/components/places/PlaceCard";
import { PLACES_SCROLL_KEY, useScrollRestore } from "@/components/places/useScrollRestore";
import { places } from "@/lib/data";
import { routes } from "@/lib/routes";
import { SceneBanner } from "@/components/ui/SceneBanner";

/**
 * `/places/` — S-12 places list (T-033; SPEC US-7 AC 1/5; DESIGN S-12).
 * Curated cards from `places.json`; 1 column at 375, 2 at ≥640. The scroll offset is restored
 * only when S-13's back control armed the intent (B-025); any other entry starts at the top.
 * Data is bundled, so offline is identical.
 */
export default function PlacesPage() {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState(false);
  const { onNavigate } = useScrollRestore(PLACES_SCROLL_KEY);

  useEffect(() => {
    setMounted(true);
  }, []);

  const failed = error || places.length === 0;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="places.title" back backHref={routes.home} />

      <SceneBanner preset="globe" arabic="مَكَان">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.places")}</p>
      </SceneBanner>

      {failed ? (
        <ErrorState
          title={t("sys.error.title")}
          body={t("sys.error.body")}
          retry={{ label: t("action.retry"), onClick: () => setError(false) }}
          home={{ label: t("sys.error.home"), href: routes.home }}
        />
      ) : !mounted ? (
        <div aria-busy="true" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Skeleton variant="card" className="min-h-[15rem]" />
          <Skeleton variant="card" className="min-h-[15rem]" />
          <Skeleton variant="card" className="min-h-[15rem]" />
        </div>
      ) : (
        <div
          data-testid="place-list"
          onClickCapture={(event) => {
            if ((event.target as HTMLElement).closest("a")) onNavigate();
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {places.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      )}
    </div>
  );
}
