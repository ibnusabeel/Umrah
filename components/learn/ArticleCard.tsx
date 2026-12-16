"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { IllustrationFrame } from "@/components/content/IllustrationFrame";
import { pendingLangNameKey, toContentLang } from "@/lib/content";
import type { Article } from "@/lib/schemas";
import { routes } from "@/lib/routes";

/**
 * Featured long-form article card for /learn. Kept visually distinct from the lesson cards:
 * a full-width editorial tile with a 16:9 hero, a chapter count and a reading time, so the
 * reader can tell a 12-minute essay from a 2-minute lesson at a glance.
 */
export function ArticleCard({ article }: { article: Article }) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = contentLang === "EN" && article.titleEN ? article.titleEN : article.titleTH;
  const subtitle = contentLang === "EN" && article.subtitleEN ? article.subtitleEN : article.subtitleTH;
  const pending = contentLang === "EN" && !article.titleEN;
  const pendingKey = pendingLangNameKey(contentLang);

  return (
    <article
      data-testid="article-card"
      className="group overflow-hidden rounded-lg border border-line bg-surface shadow-card card-lift"
    >
      <Link href={routes.article(article.id)} className="flex flex-col">
        <div className="relative">
          <IllustrationFrame
            src={article.hero}
            altKey="articles.illustration"
            aspect="16 / 9"
            fallbackIcon={BookOpen}
            fallbackLabelKey="lesson.image.fallback"
            className="rounded-none"
          />
          <span className="absolute start-3 top-3 inline-flex items-center rounded-full border border-hairline-gold bg-surface/95 px-2.5 py-1 text-caption font-strong uppercase tracking-label text-gold-ink">
            {t("articles.featured")}
          </span>
        </div>
        <div className="flex items-start gap-2 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-caption uppercase tracking-label text-text-muted">
              {t("articles.minutes", { n: article.estimatedMinutes })} · {t("articles.chapters", { n: article.sections.length })}
            </p>
            <h3 className="mt-1.5 text-balance text-h3 font-strong text-text">{title}</h3>
            <p className="mt-1 text-bodysm text-text-soft">{subtitle}</p>
            {pending && pendingKey ? (
              <p className="mt-1 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
            ) : null}
            <span className="mt-3 inline-flex items-center gap-1 text-label font-strong text-primary">
              {t("articles.read")}
              <ArrowUpRight aria-hidden className="size-4 transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
