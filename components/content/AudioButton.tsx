"use client";

import { Loader2, Pause, Play } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import type { AudioStatus } from "@/lib/audio";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * C-9 AudioButton (T-021; DESIGN §Component library).
 *
 * - `unavailable` renders the deck's TEXT NOTE, never a dead button (US-2 AC 8 / US-4 edge).
 * - The accessible name swaps play ⇄ pause; `aria-pressed` is deliberately not used (C-9).
 * - `loading` is a ≤1 s spinner state owned by AudioProvider.
 * - There is one global `<audio>`; this component is a control surface only.
 */
export type AudioButtonProps = {
  /** Manifest source. `null` forces the unavailable note even if `state` says idle. */
  src: string | null;
  state: AudioStatus | "unavailable";
  onPlay: () => void;
  onPause: () => void;
  /** `guide.audio.unavailable` or `dua.audio.unavailable` (same meaning, screen-specific copy). */
  unavailableKey?: TranslateKey;
  className?: string;
};

export function AudioButton({
  src,
  state,
  onPlay,
  onPause,
  unavailableKey = "guide.audio.unavailable",
  className,
}: AudioButtonProps) {
  const { t } = useI18n();
  // T-021: a missing source OR a media error is the same user-facing state — a text note.
  const unavailable = state === "unavailable" || state === "error" || !src;

  if (unavailable) {
    return (
      <p role="note" data-testid="audio-unavailable" className={cn("text-bodysm text-text-muted", className)}>
        {t(unavailableKey)}
      </p>
    );
  }

  const playing = state === "playing";
  const loading = state === "loading";
  const label = loading ? t("guide.audio.loading") : playing ? t("guide.audio.pause") : t("guide.audio.play");

  return (
    <button
      type="button"
      onClick={playing ? onPause : onPlay}
      disabled={loading}
      aria-label={label}
      aria-busy={loading || undefined}
      data-testid="audio-button"
      data-state={state}
      className={cn(
        "inline-flex min-h-touch items-center gap-2 rounded-md border border-border px-3 text-label text-text",
        "transition-colors duration-fast hover:bg-surface-tint disabled:opacity-70",
        className,
      )}
    >
      {loading ? (
        <Loader2 aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />
      ) : playing ? (
        <Pause aria-hidden className="size-5" />
      ) : (
        <Play aria-hidden className="size-5 rtl:-scale-x-100" />
      )}
      <span>{label}</span>
    </button>
  );
}
