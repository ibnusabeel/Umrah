"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, House, RotateCcw, Sparkles } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { ErrorState } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { pick, pendingLangNameKey, toContentLang } from "@/lib/content";
import { lessonsById } from "@/lib/data";
import { routes } from "@/lib/routes";
import { answeredCount, correctCount, useQuizStore } from "@/stores/quiz";

/**
 * S-11 quiz result (T-032; SPEC US-6 AC 4/5 + edge cases; DESIGN S-11).
 *
 * Three branches, all encouraging: pass (3/3), partial (1–2), zero (0). Partial lists the missed
 * questions as links back to the lesson; no branch prints a raw score without context and none
 * uses shame wording. The route is unreachable until all three questions are answered: the guard
 * replaces it with S-10 Q1 (a reload has no session at all, so S-10 then sends the pilgrim to S-8).
 */
export function QuizResult({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const lesson = lessonsById.get(id);
  const session = useQuizStore((state) => state.sessions[id]);
  const resetQuiz = useQuizStore((state) => state.reset);

  const answered = answeredCount(session);
  const ready = Boolean(lesson && session?.started && answered === lesson.quiz.questions.length);

  useEffect(() => {
    if (!lesson) return;
    if (!session?.started || answeredCount(session) < lesson.quiz.questions.length) {
      router.replace(routes.quiz(lesson.id));
    }
  }, [lesson, router, session]);

  if (!lesson) {
    return (
      <ErrorState
        title={t("sys.error.title")}
        body={t("sys.error.body")}
        home={{ label: t("sys.error.home"), href: routes.learn }}
      />
    );
  }

  if (!ready) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4 pt-2">
        <Skeleton lines={1} className="w-1/2" />
        <Skeleton variant="card" className="min-h-[10rem]" />
      </div>
    );
  }

  const contentLang = toContentLang(lang);
  const pendingKey = pendingLangNameKey(contentLang);
  const correctIndexes = lesson.quiz.questions.map((question) => question.correctIndex);
  const correct = correctCount(session, correctIndexes);
  const branch = correct === 3 ? "pass" : correct === 0 ? "zero" : "partial";
  const title =
    branch === "pass"
      ? t("quiz.result.pass.title")
      : branch === "zero"
        ? t("quiz.result.zero.title")
        : t("quiz.result.partial.title", { n: correct });
  const body =
    branch === "pass"
      ? t("quiz.result.pass.body")
      : branch === "zero"
        ? t("quiz.result.zero.body")
        : t("quiz.result.partial.body");

  const wrong = lesson.quiz.questions
    .map((question, index) => ({ question, index }))
    .filter(({ question, index }) => session?.answers[index] !== question.correctIndex)
    .map(({ question, index }) => ({
      index,
      prompt: pick(question, "question", contentLang),
    }));

  const retake = () => {
    resetQuiz(lesson.id, lesson.quiz.questions.length);
    router.push(routes.quiz(lesson.id));
  };

  const ringLength = 276.46;
  const filled = (correct / lesson.quiz.questions.length) * ringLength;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div data-reveal className="flex flex-col items-center gap-3 pt-4 text-center">
        <div aria-hidden className="relative grid size-28 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90 rtl:-scale-x-100">
            <circle cx="50" cy="50" r="44" fill="none" stroke="var(--c-line)" strokeWidth="8" />
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="var(--c-primary)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${filled} ${ringLength}`}
            />
          </svg>
          <span dir="ltr" className="tnum text-h2 text-text">
            {correct}/{lesson.quiz.questions.length}
          </span>
        </div>
        <h1 className="max-w-prose text-h2 text-balance text-text">{title}</h1>
        <p className="max-w-prose text-body text-text-muted">{body}</p>
      </div>

      {branch === "partial" && wrong.length > 0 ? (
        <div data-testid="quiz-wrong-list" data-reveal className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 shadow-card">
          {wrong.map(({ index, prompt }) => (
            <Link
              key={index}
              href={routes.lesson(lesson.id)}
              data-testid="quiz-wrong-item"
              className="inline-flex min-h-touch items-center text-start text-label text-primary underline underline-offset-2"
            >
              {t("quiz.result.wrongItem", { n: index + 1, question: prompt.value })}
            </Link>
          ))}
          {pendingKey && wrong.some(({ prompt }) => prompt.pending) ? (
            <p className="text-caption text-text-muted">
              {t("sys.content.pending", { lang: t(pendingKey) })}
            </p>
          ) : null}
        </div>
      ) : null}

      <div data-reveal className="mt-2 flex flex-wrap items-center justify-center gap-3">
        {branch === "pass" ? (
          <>
            <Link
              href={routes.learn}
              className="inline-flex min-h-touch items-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground"
            >
              <Sparkles aria-hidden className="size-5" />
              {t("quiz.result.otherLesson")}
            </Link>
            <Link
              href={routes.home}
              className="inline-flex min-h-touch items-center gap-2 rounded-md border border-border px-4 text-label text-primary"
            >
              <House aria-hidden className="size-5" />
              {t("quiz.result.home")}
            </Link>
          </>
        ) : null}

        {branch === "partial" ? (
          <>
            <button
              type="button"
              onClick={retake}
              data-testid="quiz-retake"
              className="inline-flex min-h-touch items-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground"
            >
              <RotateCcw aria-hidden className="size-5" />
              {t("quiz.result.retake")}
            </button>
            <Link
              href={routes.home}
              className="inline-flex min-h-touch items-center gap-2 rounded-md border border-border px-4 text-label text-primary"
            >
              <House aria-hidden className="size-5" />
              {t("quiz.result.home")}
            </Link>
          </>
        ) : null}

        {branch === "zero" ? (
          <>
            <Link
              href={routes.lesson(lesson.id)}
              className="inline-flex min-h-touch items-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground"
            >
              <BookOpen aria-hidden className="size-5" />
              {t("quiz.result.readLesson")}
            </Link>
            <button
              type="button"
              onClick={retake}
              data-testid="quiz-retake"
              className="inline-flex min-h-touch items-center gap-2 rounded-md border border-border px-4 text-label text-primary"
            >
              <RotateCcw aria-hidden className="size-5" />
              {t("quiz.result.retake")}
            </button>
            <Link
              href={routes.home}
              className="inline-flex min-h-touch items-center gap-2 rounded-md border border-border px-4 text-label text-primary"
            >
              <House aria-hidden className="size-5" />
              {t("quiz.result.home")}
            </Link>
          </>
        ) : null}
      </div>
    </div>
  );
}
