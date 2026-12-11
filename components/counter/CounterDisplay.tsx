"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { DotCounter } from "@/components/home/DotCounter";
import { SanctuaryScene } from "@/components/three/SanctuaryScene";
import { counterCap } from "@/lib/counter";
import { loadGsap, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type CounterMode = "tawaf" | "sai";

export type CounterDisplayProps = {
  mode: CounterMode;
  value: number | null;
  liveMessage: string;
  storageFailed?: boolean;
  hint?: string;
  className?: string;
};

const valueMarker = "\u0000";
const totalMarker = "\u0001";

function splitTemplate(template: string): { before: string; after: string } {
  const [before = "", rest = ""] = template.split(valueMarker);
  const [separator = "", trailing = ""] = rest.split(totalMarker);
  return { before: before.trim(), after: `${separator}${counterCap}${trailing}`.trim() };
}

/**
 * The count is the room: a deep brand arch with a huge numeral, brass trip dots and the orbit
 * scene turning behind it — seven beads, lit one by one as the rounds are completed.
 *
 * v3: the 3D object is the progress bar. Everything decorative stays aria-hidden, and the polite
 * live region remains the only thing a screen reader hears on a press.
 */
export function CounterDisplay({ mode, value, liveMessage, storageFailed = false, hint, className }: CounterDisplayProps) {
  const { t } = useI18n();
  const template = t(mode === "sai" ? "counter.trip" : "counter.round", { n: valueMarker, total: totalMarker });
  const { before, after } = splitTemplate(template);
  const numeral = useRef<HTMLElement>(null);

  // The number is the one thing that changes on a press, so it gets the movement: a short rise
  // from below the baseline, like a bead dropping onto the string.
  useEffect(() => {
    const el = numeral.current;
    if (!el || value === null || prefersReducedMotion()) return;
    let cancelled = false;
    void (async () => {
      const gsap = await loadGsap();
      if (cancelled || !el.isConnected) return;
      gsap.fromTo(el, { yPercent: 16, opacity: 0.4 }, { yPercent: 0, opacity: 1, duration: 0.34, ease: "power3.out" });
    })();
    return () => {
      cancelled = true;
    };
  }, [value]);

  return (
    <div
      className={cn(
        "relative flex flex-col items-center overflow-hidden rounded-t-[9rem] rounded-b-lg border border-hairline-gold bg-brand px-5 pb-20 pt-7 text-brand-ink shadow-brand",
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0">
        <SanctuaryScene preset="orbit" quality="hero" progress={value ? Math.min(1, value / 7) : 0} />
        <div className="scene-dim absolute inset-0" />
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-2 rounded-t-[8rem] rounded-b-md border border-brand-line"
      />

      <p aria-hidden className="relative text-bodysm text-brand-ink-muted">{before}</p>
      <p aria-hidden className="relative mt-1 text-counter leading-none tnum text-brand-ink">
        {/* S-4: until rehydration the numeral is an em dash — never "0" (which would read as a
            count) and never a hyphen (which reads as a minus sign next to a counter). */}
        <bdi ref={numeral} dir="ltr" className="inline-block">
          {value ?? "—"}
        </bdi>
      </p>
      <p aria-hidden className="relative mt-2 text-h2 tnum text-lamp">
        <bdi dir="ltr">{after}</bdi>
      </p>
      <DotCounter value={value ?? 0} total={value === null ? 0 : counterCap} className="relative mt-3" />
      {hint ? <p className="relative mt-4 max-w-[18rem] text-center text-caption text-brand-ink-muted">{hint}</p> : null}
      {value === null ? null : <p role="status" aria-live="polite" className="sr-only">{liveMessage}</p>}
      {storageFailed ? (
        <p
          aria-label={t("counter.storage.chipAria")}
          className="relative mt-2 inline-flex items-center rounded-full bg-gold-soft px-3 py-1 text-caption text-gold-ink"
        >
          {t("counter.storage.notSaved")}
        </p>
      ) : null}
    </div>
  );
}
