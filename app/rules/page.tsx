"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { DisclaimerBlock } from "@/components/system/DisclaimerBlock";
import { SceneBanner } from "@/components/ui/SceneBanner";
import { ConditionCard } from "@/components/conditions/ConditionCard";
import { ProhibitionGrid } from "@/components/conditions/ProhibitionGrid";
import { conditions, prohibitions } from "@/lib/data";
import { routes } from "@/lib/routes";

/**
 * `/rules/` — S-14 conditions & prohibitions (T-034; SPEC US-8 AC 1–5 + edge cases; DESIGN S-14).
 *
 * Section A lists the pre-tawaf conditions; Section B renders exactly the nine prohibitions from
 * `conditions.json` as a single-open IconCard grid (1 col at 375, 2 at ≥640). The C-3.5 disclaimer
 * is visible in-line at the top of Section B, and each expanded card deep-links to the right Q&A
 * category/question. Grid order and text alignment mirror under RTL automatically.
 */
export default function RulesPage() {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const failed = error || conditions.length === 0 || prohibitions.length === 0;

  return (
    <div className="flex flex-col gap-5 pt-2">
      <AppBar titleKey="conditions.title" back backHref={routes.home} />

      <SceneBanner preset="star" arabic="أَحْكَام">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.rules")}</p>
      </SceneBanner>

      {failed ? (
        <ErrorState
          title={t("conditions.error")}
          body={t("sys.error.body")}
          retry={{ label: t("action.retry"), onClick: () => setError(false) }}
          home={{ label: t("sys.error.home"), href: routes.home }}
        />
      ) : !mounted ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton lines={1} className="w-1/2" />
          <Skeleton variant="card" className="min-h-[6rem]" />
          <Skeleton variant="card" className="min-h-[6rem]" />
          <Skeleton variant="card" className="min-h-[6rem]" />
        </div>
      ) : (
        <>
          <section data-reveal aria-labelledby="conditions-section-a" className="flex flex-col gap-3">
            <h2 id="conditions-section-a" className="text-h3 text-text">
              {t("conditions.sectionA")}
            </h2>
            <div data-testid="condition-list" className="flex flex-col gap-3">
              {conditions.map((condition) => (
                <ConditionCard key={condition.id} condition={condition} />
              ))}
            </div>
          </section>

          <section data-reveal aria-labelledby="conditions-section-b" className="flex flex-col gap-3">
            <h2 id="conditions-section-b" className="text-h3 text-text">
              {t("conditions.sectionB")}
            </h2>
            <DisclaimerBlock />
            <ProhibitionGrid items={prohibitions} />
          </section>
        </>
      )}
    </div>
  );
}
