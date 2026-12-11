"use client";

import { useState } from "react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

/**
 * S-17 First run without network (DESIGN §Screens, ARCH §Data flow 5).
 * Explains, never shows a raw error. Used by the `/offline/` navigation fallback route and later
 * reused by `/more/offline-firstrun/` (T-062) with the same copy.
 *
 * States: default → `trying` (retry spins) → failed (`sys.offline.firstrun.failed`).
 * Retry = a real reload: the browser re-attempts the network and the SW serves the page if it
 * can. Nothing is written to storage here.
 */
export type FirstRunOfflineProps = {
  className?: string;
  /** Optional: overrides the reload (tests / T-062 route wrapper). */
  onRetry?: () => void;
};

export function FirstRunOffline({ className, onRetry }: FirstRunOfflineProps) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "trying" | "failed">("idle");

  const retry = () => {
    setState("trying");
    if (onRetry) {
      onRetry();
      return;
    }
    if (typeof window === "undefined") return;
    // A failed reload on an offline device usually fires `offline` before unload; mark failed
    // after a short grace so the button never spins forever if the network stack blocks.
    window.setTimeout(() => setState("failed"), 4000);
    window.location.reload();
  };

  return (
    <div className={cn("flex flex-col items-center gap-4 px-6 py-12 text-center", className)}>
      <span aria-hidden className="grid size-20 place-items-center rounded-full border border-line bg-sky-soft shadow-card">
        <WifiOff className="size-9 text-sky-ink" />
      </span>
      <h1 className="max-w-prose text-h1 text-balance text-text">{t("sys.offline.firstrun.title")}</h1>
      <p className="max-w-prose text-body text-text-muted">{t("sys.offline.firstrun.body")}</p>
      <p className="max-w-prose text-bodysm text-text-muted">{t("sys.offline.firstrun.hint")}</p>
      <button
        type="button"
        onClick={retry}
        disabled={state === "trying"}
        aria-busy={state === "trying"}
        className="mt-2 inline-flex min-h-primary w-full max-w-xs items-center justify-center rounded-md bg-primary px-6 text-label text-primary-foreground shadow-shelf active:translate-y-[2px] active:shadow-none disabled:opacity-70"
      >
        {state === "trying" ? (
          <LoaderCircle aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />
        ) : (
          t("action.retry")
        )}
      </button>
      {state === "failed" ? (
        <p role="status" className="max-w-prose text-bodysm text-danger">
          {t("sys.offline.firstrun.failed")}
        </p>
      ) : null}
    </div>
  );
}
