"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

/**
 * C-31 LimitationNotice (DESIGN rev9; SPEC §C-5, D-010).
 *
 * Screen-level, permanent audio-limitation notice for the Step Guide (above the step content)
 * and the Du'a library (under the app bar).
 *
 * Static only: an `<aside>` with no role, no `aria-live`, not focusable, not dismissible, no
 * warning icon, no retry. Calm informational tint (`--c-sky-soft` / `--c-sky-ink`),
 * never a destructive/error colour. The copy carries the meaning on its own — no icon may stand
 * in for the sentence, because a pictogram reads as an alert/warning in exactly the register
 * D-010 forbids.
 */
export type LimitationNoticeProps = {
  screen: "guide" | "dua";
  className?: string;
};

export function LimitationNotice({ screen, className }: LimitationNoticeProps) {
  const { t } = useI18n();

  return (
    <aside
      data-testid="audio-limitation"
      data-screen={screen}
      className={cn("rounded-lg bg-sky-soft px-4 py-3 text-bodysm text-sky-ink", className)}
    >
      {t(screen === "guide" ? "guide.audio.limitation" : "dua.audio.limitation")}
    </aside>
  );
}
