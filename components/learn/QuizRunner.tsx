"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ErrorState } from "@/components/system/ErrorState";
import { ProgressBar } from "@/components/system/ProgressBar";
import { Skeleton } from "@/components/system/Skeleton";
import { QuizFeedback } from "@/components/learn/QuizFeedback";
import { pick, pendingLangNameKey, toContentLang } from "@/lib/content";
import { lessonsById } from "@/lib/data";
import { routes } from "@/lib/routes";
import { useQuizStore } from "@/stores/quiz";
import { cn } from "@/lib/utils";
import { MOTION, loadGsap, prefersReducedMotion } from "@/lib/motion";

/**
 * S-10 quiz question (T-032; SPEC US-6 AC 3/7 + edge cases; DESIGN S-10).
 *
 * - One question at a time, answers ≥56px (`min-h-primary`), no re-answer after submitting.
 * - Immediate polite feedback: word + icon + one-line explanation; the correct option is marked.
 * - After exactly 3 answers the last button navigates to S-11.
 * - There is no persisted quiz state: a reload finds no session and returns to the lesson list.
 */
export function QuizRunner({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const lesson = lessonsById.get(id);
  const session = useQuizStore((state) => state.sessions[id]);
  const submitAnswer = useQuizStore((state) => state.answer);
  const [index, setIndex] = useState(0);
  const questionRef = useRef<HTMLDivElement>(null);

  // The next question rises into place; the option buttons keep their identity so the tap
  // feedback from the previous question is never replayed as an entrance.
  useEffect(() => {
    const node = questionRef.current;
    if (!node || prefersReducedMotion()) return;
    void loadGsap().then((gsap) => {
      gsap.fromTo(node, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.36, ease: MOTION.ease, clearProps: "transform" });
    });
  }, [index]);

  useEffect(() => {
    if (lesson && !session?.started) router.replace(routes.learn);
  }, [lesson, router, session?.started]);

  if (!lesson) {
    return (
      <ErrorState
        title={t("sys.error.title")}
        body={t("sys.error.body")}
        home={{ label: t("sys.error.home"), href: routes.learn }}
      />
    );
  }

  if (!session?.started) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4 pt-2">
        <Skeleton lines={1} />
        <Skeleton variant="card" className="min-h-[11.25rem]" />
      </div>
    );
  }

  const contentLang = toContentLang(lang);
  const pendingKey = pendingLangNameKey(contentLang);
  const question = lesson.quiz.questions[index];
  const selected = session.answers[index] ?? null;
  const answered = selected !== null;
  const correctIndex = question.correctIndex;
  const prompt = pick(question, "question", contentLang);
  const chosenOption = selected !== null ? question.options[selected] : undefined;
  const explanation = chosenOption ? pick(chosenOption, "explanation", contentLang) : undefined;
  const pendingNote =
    (prompt.pending || explanation?.pending) && pendingKey
      ? t("sys.content.pending", { lang: t(pendingKey) })
      : undefined;

  const next = () => {
    if (index < lesson.quiz.questions.length - 1) setIndex(index + 1);
    else router.push(routes.result(lesson.id));
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="lessons.title" back backHref={routes.lesson(lesson.id)} />

      <ProgressBar value={index + 1} max={lesson.quiz.questions.length} label={t("quiz.progress", { n: index + 1 })} />

      <div ref={questionRef} className="flex flex-col gap-3">
        <h2 id="quiz-question" className="text-h3 text-text">
          {prompt.value}
        </h2>

        <div role="group" aria-labelledby="quiz-question" className="flex flex-col gap-2">
        {question.options.map((option, optionIndex) => {
          const text = pick(option, "text", contentLang);
          const isCorrect = optionIndex === correctIndex;
          const isChosenWrong = answered && optionIndex === selected && !isCorrect;
          return (
            <button
              key={optionIndex}
              type="button"
              data-testid="quiz-option"
              data-state={answered ? (isCorrect ? "correct" : isChosenWrong ? "wrong" : "neutral") : "unanswered"}
              disabled={answered}
              onClick={() => submitAnswer(lesson.id, index, optionIndex)}
              className={cn(
                "flex min-h-primary w-full items-center gap-2 rounded-md border px-4 py-3 text-start text-body",
                !answered && "border-border bg-surface text-text",
                answered && isCorrect && "border-primary bg-primary-soft text-primary",
                isChosenWrong && "border-gold-ink bg-gold-soft text-gold-ink",
                answered && !isCorrect && !isChosenWrong && "border-line bg-surface text-text-muted",
              )}
            >
              <span className="min-w-0 flex-1">{text.value}</span>
              {answered && isCorrect ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-caption">
                  <CheckCircle2 aria-hidden className="size-5" />
                  <span className="sr-only">{t("quiz.feedback.correct")}</span>
                </span>
              ) : null}
              {isChosenWrong ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-caption">
                  <XCircle aria-hidden className="size-5" />
                  <span className="sr-only">{t("quiz.feedback.wrong")}</span>
                </span>
              ) : null}
            </button>
          );
        })}
        </div>
      </div>

      {answered && explanation ? (
        <QuizFeedback
          kind={selected === correctIndex ? "correct" : "wrong"}
          explanation={explanation.value}
          pendingNote={pendingNote}
        />
      ) : null}

      {answered ? (
        <button
          type="button"
          data-testid="quiz-next"
          onClick={next}
          className="inline-flex min-h-touch items-center justify-center rounded-md bg-primary px-4 text-label text-primary-foreground"
        >
          {index < lesson.quiz.questions.length - 1 ? t("quiz.next") : t("quiz.finish")}
        </button>
      ) : null}
    </div>
  );
}
