"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { ProgressBar } from "@/components/system/ProgressBar";
import { ErrorState } from "@/components/system/ErrorState";
import { LimitationNotice } from "@/components/content/LimitationNotice";
import { StepCard } from "@/components/guide/StepCard";
import { StepPager } from "@/components/guide/StepPager";
import { useStepSwipe } from "@/components/guide/useStepSwipe";
import { SanctuaryScene } from "@/components/three/SanctuaryScene";
import { MOTION, loadGsap, prefersReducedMotion } from "@/lib/motion";
import { useProgressStore } from "@/stores/progress";
import { steps } from "@/lib/data";
import { stepTitle, toContentLang } from "@/lib/content";
import { routes } from "@/lib/routes";

/**
 * S-3 / S-3c Step guide (T-022; SPEC US-2 AC 1-10; DESIGN rev8).
 *
 * Entry rule: `?step=n` → that step; `?step=next` or no param → the next incomplete step, or the
 * completion state when all 8 are done. Completion is never shown before all 8 are done and is not
 * re-shown on a later `?step=n` visit.
 */
export type GuideScreenProps = { stepParam: string | null };

const clampStep = (value: number): number => Math.min(8, Math.max(1, value));

export function GuideScreen({ stepParam }: GuideScreenProps) {
  const { t, lang } = useI18n();
  const router = useRouter();

  const hydrated = useProgressStore((s) => s.hydrated);
  const stepsDone = useProgressStore((s) => s.stepsDone);
  const toggleStep = useProgressStore((s) => s.toggleStep);

  const numericParam = stepParam !== null && /^[1-8]$/.test(stepParam) ? Number(stepParam) : null;
  const allDone = stepsDone.length >= steps.length;
  const nextIncomplete = steps.find((step) => !stepsDone.includes(step.id))?.stepNo ?? 1;

  const [stepNo, setStepNo] = useState<number>(numericParam ?? nextIncomplete);
  const [showComplete, setShowComplete] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [routeError, setRouteError] = useState(false);
  const previousStep = useRef(stepNo);
  const cardRef = useRef<HTMLDivElement>(null);
  const renderedStep = useRef(stepNo);

  // URL → state. `?step=n` always wins; `next`/absent follows the checklist until all 8 are done.
  useEffect(() => {
    if (!hydrated) return;
    if (numericParam !== null) {
      setStepNo(numericParam);
      setShowComplete(false);
      return;
    }
    if (allDone) {
      setShowComplete(true);
      return;
    }
    setShowComplete(false);
    setStepNo(nextIncomplete);
  }, [hydrated, numericParam, allDone, nextIncomplete]);

  // D-010: no audio can play in v1, so there is nothing to stop on a step change.

  const step = steps.find((entry) => entry.stepNo === stepNo);
  const contentLang = toContentLang(lang);
  // Marking step 8 done while the URL still says `?step=8` must show S-3c immediately; the URL
  // effect above deliberately does not treat a numeric deep link as completion on a later visit.
  const completionVisible = showComplete || (justCompleted && allDone);

  useEffect(() => {
    if (!step || previousStep.current === stepNo) return;
    previousStep.current = stepNo;
    setAnnouncement(t("guide.step.changeLive", { n: stepNo, title: stepTitle(step, contentLang).value }));
  }, [stepNo, step, contentLang, t]);

  // Motion: a step change slides the sheet in from the direction of travel (never on first paint —
  // the route-level PageTransition owns the entrance). Transform lives on an inner wrapper, not on
  // the sticky/animated ancestors, so the guide's fixed pager keeps its containing block.
  useEffect(() => {
    const el = cardRef.current;
    const from = renderedStep.current;
    if (!el || from === stepNo) return;
    renderedStep.current = stepNo;
    if (prefersReducedMotion()) return;
    let cancelled = false;
    void loadGsap().then((gsap) => {
      if (cancelled) return;
      gsap.fromTo(
        el,
        { opacity: 0, x: stepNo > from ? 24 : -24 },
        { opacity: 1, x: 0, duration: 0.34, ease: MOTION.ease, clearProps: "transform" },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [stepNo, completionVisible]);

  const navigate = (next: number) => {
    const target = clampStep(next);
    setStepNo(target);
    setShowComplete(false);
    setJustCompleted(false);
    // The step sheet grows with its content and the document is the scroller, so a new step must
    // start at the top of the page instead of inheriting the previous step's scroll offset.
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
    router.replace(routes.guide(target));
  };

  const { swipeHandlers, swipeStyle } = useStepSwipe({
    onNext: () => navigate(stepNo + 1),
    onPrev: () => navigate(stepNo - 1),
    disabled: !hydrated || completionVisible,
  });

  const onToggleDone = () => {
    if (!step) return;
    const willBeDone = !stepsDone.includes(step.id);
    toggleStep(step.stepNo);
    if (willBeDone && step.stepNo === 8 && stepsDone.length === 7) {
      // "...and after marking step 8" (DESIGN S-3c) - show the completion state immediately.
      setJustCompleted(true);
    }
  };

  if (routeError || !step) {
    return (
      <div className="pt-2 pb-[calc(var(--nav-bar-h)+var(--safe-bottom))]">
        <AppBar titleKey="guide.title" back backHref={routes.home} subtitle={t("guide.progress", { n: stepsDone.length })} />
        <ErrorState
          title={t("guide.error")}
          body={t("sys.error.body")}
          retry={{ label: t("action.retry"), onClick: () => setRouteError(false) }}
          home={{ label: t("sys.error.home"), href: routes.home }}
        />
      </div>
    );
  }

  return (
    <div
      className={
        completionVisible
          ? "flex flex-col gap-4 pt-2 pb-[calc(var(--nav-bar-h)+var(--safe-bottom))]"
          : "flex flex-col gap-4 pt-2"
      }
    >
      <AppBar titleKey="guide.title" back backHref={routes.home} />

      <ProgressBar value={stepsDone.length} max={steps.length} label={t("guide.progress", { n: stepsDone.length })} />

      {/* C-31: screen-level audio limitation, above the step content (D-010). */}
      <LimitationNotice screen="guide" />

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {completionVisible ? (
        <section data-testid="guide-complete" className="overflow-hidden rounded-lg border border-line bg-primary-soft p-6 text-primary-ink shadow-raised">
          <div aria-hidden className="relative -mx-6 -mt-6 mb-5 h-32 overflow-hidden border-b border-line-strong bg-brand">
            <SanctuaryScene preset="path" quality="band" step={steps.length} total={steps.length} />
            <div className="scene-veil absolute inset-x-0 bottom-0 h-10" />
          </div>
          <h2 className="text-h2 text-balance">{t("guide.complete.title")}</h2>
          <p className="mt-2 text-body">{t("guide.complete.body")}</p>
          <ol className="mt-4 flex flex-col gap-1.5">
            {steps.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 text-label">
                <Check aria-hidden className="size-4 shrink-0" />
                <span>{stepTitle(entry, contentLang).value}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={routes.home}
              className="inline-flex min-h-touch items-center rounded-md border border-primary bg-primary px-4 text-label text-primary-foreground shadow-card transition-transform duration-fast hover:-translate-y-px motion-reduce:transform-none"
            >
              {t("guide.complete.home")}
            </Link>
            <button
              type="button"
              onClick={() => navigate(1)}
              className="inline-flex min-h-touch items-center rounded-md border border-border bg-surface px-4 text-label text-text shadow-card transition-transform duration-fast hover:-translate-y-px motion-reduce:transform-none"
            >
              {t("guide.complete.review")}
            </button>
          </div>
        </section>
      ) : (
        <>
          <div data-testid="step-swipe" {...swipeHandlers} style={swipeStyle}>
            <div ref={cardRef}>
              <StepCard
              step={step}
              total={steps.length}
              done={stepsDone.includes(step.id)}
              onToggleDone={onToggleDone}
                rulesLink={step.rulesLink}
              />
            </div>
          </div>

          <StepPager
            index={step.stepNo}
            total={steps.length}
            onPrev={() => navigate(stepNo - 1)}
            onNext={() => navigate(stepNo + 1)}
            disabledPrev={step.stepNo <= 1}
            disabledNext={step.stepNo >= steps.length}
            className="sticky bottom-[calc(var(--nav-bar-h)+var(--safe-bottom))] z-10 rounded-md bg-bg py-2 lg:bottom-2"
          />
        </>
      )}
    </div>
  );
}
