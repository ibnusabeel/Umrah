"use client";

import { useRef } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { swipeToStep } from "@/lib/dir";

/**
 * US-2 AC 6 / DESIGN S-3 — swipe is an affordance on top of explicit buttons, never the only way.
 *
 * - `touch-action: pan-y` lets vertical scrolling win (step 5 is long).
 * - A gesture that starts on a link/button is ignored so tapping "อ่านเต็ม" never navigates a step.
 * - Threshold: 25% of the card width OR 0.5 px/ms velocity, direction-aware via `lib/dir.ts`.
 */
export type StepSwipeOptions = {
  onNext: () => void;
  onPrev: () => void;
  disabled?: boolean;
};

type Start = { x: number; y: number; t: number; pointerId: number; width: number };

export function useStepSwipe({ onNext, onPrev, disabled = false }: StepSwipeOptions) {
  const { lang } = useI18n();
  const start = useRef<Start | null>(null);

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (disabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("a, button, input, textarea, select")) return;
    start.current = {
      x: event.clientX,
      y: event.clientY,
      t: typeof performance !== "undefined" ? performance.now() : Date.now(),
      pointerId: event.pointerId,
      width: event.currentTarget.clientWidth,
    };
  };

  const finish = (event: React.PointerEvent<HTMLElement>) => {
    const origin = start.current;
    start.current = null;
    if (!origin || origin.pointerId !== event.pointerId || disabled) return;

    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    // Vertical intent wins; a diagonal scroll must never change the step.
    if (Math.abs(dx) <= Math.abs(dy)) return;
    if (Math.abs(dx) < 10) return;

    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - origin.t;
    const velocity = elapsed > 0 ? Math.abs(dx) / elapsed : 0;
    const distanceThreshold = origin.width > 0 ? origin.width * 0.25 : 80;
    if (Math.abs(dx) < distanceThreshold && velocity < 0.5) return;

    const direction = swipeToStep(dx, lang);
    if (direction === "next") onNext();
    else if (direction === "previous") onPrev();
  };

  return {
    swipeHandlers: {
      onPointerDown,
      onPointerUp: finish,
      onPointerCancel: () => {
        start.current = null;
      },
    },
    swipeStyle: { touchAction: "pan-y" as const },
  };
}
