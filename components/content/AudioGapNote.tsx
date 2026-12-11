"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

/**
 * C-30 AudioGapNote (DESIGN rev9; SPEC §C-5, D-010; narrowed by D-012).
 *
 * The per-record/per-step no-clip state. It replaces the play control in v1:
 * `variant` selects the Guide or Du'a copy; `density` selects the type scale.
 *
 * v2.1 — no longer mounted per record. The "no recording for this du'a" sentence repeated on every
 * du'a card, guide recite block, du'a detail and place detail, and the owner asked for it to go.
 * The limitation is now stated ONCE per screen by C-31 `LimitationNotice`; this component stays
 * because it is the designated slot for a real clip's play control in v1.1 (SPEC §C-5) and its
 * unit contract is still covered by tests. Mount it only where a missing clip must be explained
 * inline — i.e. almost never.
 *
 * Static only — no loading/error/retry state, no role, no `aria-live`, not focusable, no icon.
 * It is driven by the absent clip (`audioRef === null`), never by a media error, and it must
 * never render the transient `*.audio.unavailable` / `dua.audio.notReady` keys.
 */
export type AudioGapNoteProps = {
  variant: "step" | "record";
  /** The record/step clip. The gap renders only when this is `null` (SPEC §C-5, B-027). */
  audioRef: string | null;
  density?: "card" | "detail" | "inline";
  className?: string;
};

const DENSITY_CLASS: Record<NonNullable<AudioGapNoteProps["density"]>, string> = {
  card: "text-bodysm",
  detail: "text-body",
  inline: "text-bodysm",
};

export function AudioGapNote({ variant, audioRef, density = "inline", className }: AudioGapNoteProps) {
  const { t } = useI18n();

  // SPEC §C-5: the gap is driven by the absent clip. With a clip sourced the audio slot belongs
  // to the play control (v1.1); this note must never sit beside a working clip.
  if (audioRef !== null) return null;

  return (
    <p
      data-testid="audio-gap"
      data-variant={variant}
      className={cn("text-text-muted", DENSITY_CLASS[density], className)}
    >
      {t(variant === "step" ? "guide.audio.limitation" : "dua.audio.limitation")}
    </p>
  );
}
