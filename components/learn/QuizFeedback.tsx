"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

/**
 * S-10 immediate feedback (T-032; DESIGN S-10).
 * A polite status region (never assertive). Correct/incorrect is conveyed by icon + word + surface,
 * never colour alone, and the explanation is the option's one-line "why" from the lesson data.
 */
export type QuizFeedbackProps = {
  kind: "correct" | "wrong";
  explanation: string;
  pendingNote?: string;
  className?: string;
};

export function QuizFeedback({ kind, explanation, pendingNote, className }: QuizFeedbackProps) {
  const { t } = useI18n();
  const correct = kind === "correct";
  const Icon = correct ? CheckCircle2 : XCircle;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="quiz-feedback"
      data-kind={kind}
      className={cn(
        "flex flex-col gap-1 rounded-md p-3",
        correct ? "bg-primary-soft text-primary" : "bg-gold-soft text-gold-ink",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-label font-strong">
        <Icon aria-hidden className="size-5 shrink-0" />
        <span>{t(correct ? "quiz.feedback.correct" : "quiz.feedback.wrong")}</span>
      </p>
      <p className="text-bodysm">{explanation}</p>
      {pendingNote ? <p className="text-caption opacity-80">{pendingNote}</p> : null}
    </div>
  );
}
