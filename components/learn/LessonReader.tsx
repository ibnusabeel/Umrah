"use client";

import { useRouter } from "next/navigation";
import { BookOpen } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { IllustrationFrame } from "@/components/content/IllustrationFrame";
import { type PickedList, lessonBody, lessonReflection, lessonSummary, lessonTitle, pendingLangNameKey, toContentLang } from "@/lib/content";
import { lessonsById } from "@/lib/data";
import { routes } from "@/lib/routes";
import { useQuizStore } from "@/stores/quiz";

/**
 * S-9 lesson reader (T-031; SPEC US-6 AC 2 / edge cases; DESIGN S-9).
 *
 * - Hero illustration or the labelled C-28 fallback.
 * - Prose is capped at 65ch (`max-w-prose`) for readable Thai/EN line lengths.
 * - The start-quiz action is sticky at the bottom (56px) so it stays reachable after a long read.
 * - Starting the quiz creates the session-only answer sheet (T-032); a reload loses it by design.
 */
export function LessonReader({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const startQuiz = useQuizStore((state) => state.start);
  const lesson = lessonsById.get(id);

  if (!lesson) {
    return (
      <ErrorState
        title={t("sys.error.title")}
        body={t("sys.error.body")}
        home={{ label: t("sys.error.home"), href: routes.learn }}
      />
    );
  }

  const contentLang = toContentLang(lang);
  const title = lessonTitle(lesson, contentLang);
  const summary = lessonSummary(lesson, contentLang);
  const body = lessonBody(lesson, contentLang);
  // Optional "moment of stillness" block (lessons.json `reflectionTH`). Some lessons carry no prose
  // body at all: the reflection is then the lesson, so it is the single source of the pending note.
  const reflection = lessonReflection(lesson, contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const pending = title.pending || summary.pending || (body.value.length > 0 ? body.pending : reflection.pending);

  const begin = () => {
    startQuiz(lesson.id, lesson.quiz.questions.length);
    router.push(routes.quiz(lesson.id));
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar title={title.value} back backHref={routes.learn} />
      {lesson.titleAR && lesson.titleTransliterationTH ? (
        <div className="max-w-prose">
          <p lang="ar" dir="rtl" className="text-body text-text">{lesson.titleAR}</p>
          <p className="mt-1 text-bodysm text-text-muted">{lesson.titleTransliterationTH}</p>
        </div>
      ) : null}

      <IllustrationFrame
        src={lesson.illustration}
        altKey="lessons.title"
        aspect="4 / 3"
        fallbackIcon={BookOpen}
        fallbackLabelKey="lesson.image.fallback"
      />

      <p className="max-w-prose text-body text-text-muted">{summary.value}</p>

      {body.value.length > 0 ? (
        <div data-testid="lesson-body" className="flex max-w-prose flex-col gap-3">
          {body.value.map((paragraph, index) => (
            <p key={index} className="text-reading text-text">
              {paragraph}
            </p>
          ))}
        </div>
      ) : null}

      {reflection.value.length > 0 ? (
        <div data-testid="lesson-reflection" className="max-w-prose rounded-lg border border-line bg-surface-tint p-4">
          <h2 className="text-label font-strong text-text">{t("lesson.reflection.title")}</h2>
          <p className="mt-1 text-bodysm text-text-soft">{t("lesson.reflection.body")}</p>
          <ul className="mt-3 flex flex-col gap-3">
            {reflection.value.map((line, index) => (
              <li key={index} className="border-s-2 border-primary/40 ps-3 text-reading text-text">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {pending && pendingKey ? (
        <p className="text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
      ) : null}

      <div className="sticky bottom-[calc(var(--nav-bar-h)+var(--safe-bottom)+16px)] z-10 mt-2 bg-bg/95 py-2 backdrop-blur lg:bottom-4">
        <button
          type="button"
          data-testid="lesson-start-quiz"
          onClick={begin}
          className="inline-flex min-h-primary w-full items-center justify-center rounded-full bg-primary px-5 text-label text-primary-foreground sm:w-auto"
        >
          {t("lesson.startQuiz")}
        </button>
      </div>
    </div>
  );
}
