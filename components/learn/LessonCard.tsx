"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { IllustrationFrame } from "@/components/content/IllustrationFrame";
import { lessonSummary, lessonTitle, pendingLangNameKey, toContentLang } from "@/lib/content";
import type { Lesson } from "@/lib/schemas";
import { routes } from "@/lib/routes";

export function LessonCard({ lesson }: { lesson: Lesson }) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = lessonTitle(lesson, contentLang);
  const summary = lessonSummary(lesson, contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const pending = title.pending || summary.pending;

  return (
    <article
      data-testid="lesson-card"
      data-lesson={lesson.id}
      className="group overflow-hidden rounded-lg border border-line bg-surface shadow-card card-lift"
    >
      <Link href={routes.lesson(lesson.id)} className="flex items-stretch gap-4 p-3.5">
        <IllustrationFrame
          src={lesson.illustration}
          altKey="lessons.title"
          aspect="4 / 3"
          fallbackIcon={BookOpen}
          fallbackLabelKey="lesson.image.fallback"
          className="w-[6.25rem] shrink-0 self-center"
        />
        <div className="flex min-w-0 flex-1 items-start gap-2 py-1">
          <div className="min-w-0 flex-1">
            <p className="text-caption uppercase tracking-label text-text-muted">
              {t("lessons.minutes", { n: lesson.estimatedMinutes })} · {t("lessons.questions")}
            </p>
            <h3 className="mt-1.5 text-balance text-label font-strong text-text">{title.value}</h3>
            {lesson.titleAR && lesson.titleTransliterationTH ? (
              <>
                <p lang="ar" dir="rtl" className="mt-1 text-bodysm text-text">{lesson.titleAR}</p>
                <p className="text-caption text-text-muted">{lesson.titleTransliterationTH}</p>
              </>
            ) : null}
            <p className="mt-1 line-clamp-2 text-bodysm text-text-soft">{summary.value}</p>
            {pending && pendingKey ? (
              <p className="mt-1 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
            ) : null}
          </div>
          <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 text-text-muted transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </div>
      </Link>
    </article>
  );
}
