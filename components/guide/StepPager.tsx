"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { arrowKeyToStep } from "@/lib/dir";
import { cn } from "@/lib/utils";

export type StepPagerProps = {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  disabledPrev: boolean;
  disabledNext: boolean;
  className?: string;
};

/** Pill pager with a quiet counter between the actions; real buttons, end-disabled. */
export function StepPager({ index, total, onPrev, onNext, disabledPrev, disabledNext, className }: StepPagerProps) {
  const { t, lang } = useI18n();

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const target = arrowKeyToStep(event.key, lang);
    event.preventDefault();
    if (target === "next" && !disabledNext) onNext();
    if (target === "previous" && !disabledPrev) onPrev();
  };

  return (
    <div data-testid="step-pager" onKeyDown={onKeyDown} className={cn("flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={onPrev}
        disabled={disabledPrev}
        className="inline-flex min-h-comfortable flex-1 items-center justify-center gap-1 rounded-full border border-line bg-surface/70 px-3 text-bodysm text-text-muted backdrop-blur disabled:opacity-40"
      >
        <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
        <span className="truncate">{t("action.previous")}</span>
      </button>
      <span aria-hidden className="w-10 shrink-0 text-center text-caption text-text-muted tnum">
        {index}/{total}
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={disabledNext}
        className="inline-flex min-h-comfortable flex-[1.25] items-center justify-center gap-1 rounded-full bg-primary px-3 text-bodysm font-strong text-primary-foreground shadow-card disabled:opacity-40"
      >
        <span className="truncate">{t("action.next")}</span>
        <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" />
      </button>
    </div>
  );
}
