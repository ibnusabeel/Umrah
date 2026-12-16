"use client";

import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { EmptyState } from "@/components/system/EmptyState";
import { ErrorState } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { LessonCard } from "@/components/learn/LessonCard";
import { ArticleCard } from "@/components/learn/ArticleCard";
import { articles, lessons } from "@/lib/data";
import { routes } from "@/lib/routes";
import { SceneBanner } from "@/components/ui/SceneBanner";

/**
 * `/learn/` — S-8 lessons list (T-031; SPEC US-6 AC 1; DESIGN S-8).
 * ≥2 cards from `lessons.json`; each names a 2–3 minute duration. Data is bundled, so the list is
 * identical offline. Loading and error states are defensive and never expose a raw error.
 */
export default function LearnPage() {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const failed = error;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="lessons.title" back backHref={routes.home} />

      <SceneBanner preset="path" arabic="عِلْم">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.learn")}</p>
      </SceneBanner>

      {articles.length > 0 ? (
        <section aria-label={t("articles.featured")} className="flex flex-col gap-2">
          <ArticleCard article={articles[0]} />
        </section>
      ) : null}

      {failed ? (
        <ErrorState
          title={t("lessons.error")}
          body={t("sys.error.body")}
          retry={{ label: t("action.retry"), onClick: () => setError(false) }}
          home={{ label: t("sys.error.home"), href: routes.home }}
        />
      ) : !mounted ? (
        <div aria-busy="true" className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
          <Skeleton variant="card" className="min-h-[13.75rem]" />
          <Skeleton variant="card" className="min-h-[13.75rem]" />
        </div>
      ) : lessons.length === 0 ? (
        <EmptyState icon={BookOpen} title={t("lessons.empty")} />
      ) : (
        <div data-testid="lesson-list" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {lessons.map((lesson) => (
            <LessonCard key={lesson.id} lesson={lesson} />
          ))}
        </div>
      )}
    </div>
  );
}
