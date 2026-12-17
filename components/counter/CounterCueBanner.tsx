"use client";

import { Compass } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import type { CounterMode } from "@/lib/counter-assist";

/**
 * Displays real-time direction / Sunnah walking cues for the active round or trip (`value + 1`),
 * e.g. Safa -> Marwa vs Marwa -> Safa in Sa'i, and Ramal / Idtiba in Tawaf rounds 1-3.
 */
export function CounterCueBanner({ mode, value, cap }: { mode: CounterMode; value: number; cap: number }) {
  const { t } = useI18n();
  if (value >= cap) return null;

  const activeNumber = Math.min(cap, value + 1);
  const key =
    mode === "tawaf"
      ? activeNumber <= 3
        ? "counter.cue.tawaf.early"
        : "counter.cue.tawaf.late"
      : activeNumber % 2 === 1
        ? "counter.cue.sai.toMarwa"
        : "counter.cue.sai.toSafa";

  return (
    <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary-soft/60 px-3.5 py-2.5 text-primary-ink">
      <Compass className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <p className="text-bodysm leading-snug">{t(key, { n: activeNumber })}</p>
    </div>
  );
}
