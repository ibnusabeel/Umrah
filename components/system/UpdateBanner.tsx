"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/system/I18nProvider";
import {
  applyUpdate,
  consumeReloadOnHome,
  dismissWaiting,
  initServiceWorker,
  isHomeRoute,
  markReloadOnHome,
  maybeApplyOnHome,
  subscribeSw,
  whenActivated,
  type ApplyOutcome,
} from "@/lib/sw-client";
import { cn } from "@/lib/utils";

/**
 * S-18 App update available (T-043; DESIGN S-18; ARCH §Data flow 6; debate-4 C-3).
 *
 * - Non-blocking banner above the bottom nav, safe-area aware.
 * - Appears only when a new SW is actually waiting (`registration.waiting !== null`), at most once
 *   per waiting SW per session (handled by lib/sw-client).
 * - "Update now" on any route other than Home shows `sys.update.deferred`; the banner persists and
 *   the update is posted only when the user returns Home. A reload therefore never interrupts a
 *   count or a quiz answer (progress survives in localStorage regardless).
 * - On Home the reload follows ACTIVATION of the new SW, not `controllerchange`: `clientsClaim()`
 *   is forbidden (B-018), so an activated SW never takes over this page and `controllerchange`
 *   never fires here. Waiting for it left the banner in "updating" until it turned into "failed"
 *   although the update had activated — the button looked dead.
 * - States: available | updating | done | failed.
 */
type Phase = "hidden" | "available" | "updating" | "done" | "failed";

const UPDATE_TIMEOUT_MS = 10_000;
const RELOAD_DELAY_MS = 700;

export function UpdateBanner() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("hidden");
  const [deferred, setDeferred] = useState(false);

  /** Home only (every caller guarantees it): confirm, then reload into the new build. */
  const finish = () => {
    setPhase("done");
    toast(t("sys.update.done"));
    window.setTimeout(() => window.location.reload(), RELOAD_DELAY_MS);
  };

  const apply = async (outcome: ApplyOutcome) => {
    if (outcome === "deferred") {
      setDeferred(true);
      return;
    }
    setDeferred(false);
    if (outcome === "unavailable") {
      setPhase("failed");
      return;
    }
    // Nothing is waiting because the new SW already activated (an earlier tap, or another tab
    // asked first). There is nothing left to wait for: the reload IS the update.
    if (outcome === "activated") {
      finish();
      return;
    }
    setPhase("updating");
    const activated = await whenActivated(UPDATE_TIMEOUT_MS);
    if (activated) finish();
    else setPhase("failed");
  };

  useEffect(() => {
    initServiceWorker();
    return subscribeSw((event) => {
      if (event.type === "waiting") {
        setDeferred(false);
        setPhase((current) => (current === "hidden" ? "available" : current));
      } else if (event.type === "controlling") {
        if (isHomeRoute(window.location.pathname)) {
          finish();
        } else {
          // The new SW activated while the user was elsewhere; reload on return to Home.
          markReloadOnHome();
          setPhase("done");
        }
      }
    });
    // `finish` only reads `t`; re-subscribing on every render would be worse than a stale toast.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  // Route change: apply a deferred update on Home, or perform a pending reload on Home.
  useEffect(() => {
    if (consumeReloadOnHome(pathname)) {
      window.location.reload();
      return;
    }
    const outcome = maybeApplyOnHome(pathname);
    if (outcome) void apply(outcome);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const updateNow = () => {
    void apply(applyUpdate(pathname));
  };

  const later = () => {
    dismissWaiting();
    setPhase("hidden");
  };

  if (phase === "hidden") return null;

  return (
    <div
      data-testid="update-banner"
      data-phase={phase}
      role="status"
      aria-live="polite"
      className={cn(
        "fixed inset-x-0 z-40 mx-gutter rounded-lg bg-surface p-4 shadow-raised",
        "bottom-[calc(var(--nav-bar-h)+var(--safe-bottom)+8px)]",
      )}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
          <RefreshCw className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-label font-strong text-text">{t("sys.update.title")}</p>
          <p className="mt-1 text-bodysm text-text-muted">{t("sys.update.body")}</p>

          {phase === "failed" ? (
            <p role="alert" className="mt-2 text-bodysm text-danger">
              {t("sys.update.failed")}
            </p>
          ) : null}
          {deferred ? (
            <p data-testid="update-deferred" className="mt-2 text-bodysm text-gold-ink">
              {t("sys.update.deferred")}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="update-now"
              onClick={updateNow}
              disabled={phase === "updating" || phase === "done"}
              className="min-h-touch rounded-md bg-primary px-4 text-label text-primary-foreground disabled:opacity-60"
            >
              {phase === "updating" ? t("sys.update.updating") : phase === "failed" ? t("action.retry") : t("sys.update.now")}
            </button>
            {phase === "available" || phase === "failed" ? (
              <button
                type="button"
                data-testid="update-later"
                onClick={later}
                className="min-h-touch rounded-md border border-border px-4 text-label text-text"
              >
                {t("sys.update.later")}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
