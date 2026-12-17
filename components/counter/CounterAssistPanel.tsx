"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Compass, Footprints, MapPin, Pause, Play, ShieldCheck, Smartphone } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { Switch } from "@/components/ui/switch";
import {
  averageLapMs,
  computeElapsedMs,
  estimateDistanceMeters,
  formatDuration,
  type CounterMode,
} from "@/lib/counter-assist";
import { type GpsLiveState, type MotionStatus, requestMotionPermission } from "@/lib/use-counter-sensors";
import { useCounterSessionStore, type ModeSession } from "@/stores/counter-session";
import { cn } from "@/lib/utils";

export type CounterAssistPanelProps = {
  mode: CounterMode;
  hydrated: boolean;
  session: ModeSession;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  motionStatus: MotionStatus;
  gpsState: GpsLiveState;
  gpsSuggestion: boolean;
  onConfirmGpsLap: () => void;
  onDismissGpsLap: () => void;
  onMotionDenied: () => void;
};

function formatDistanceLabel(meters: number, lang: "th" | "en" | "ar"): string {
  if (meters < 1000) {
    if (lang === "th") return `${meters} ม.`;
    if (lang === "ar") return `${meters} م`;
    return `${meters} m`;
  }
  const km = (meters / 1000).toFixed(1);
  if (lang === "th") return `${km} กม.`;
  if (lang === "ar") return `${km} كم`;
  return `${km} km`;
}

export function CounterAssistPanel({
  mode,
  hydrated,
  session,
  wakeLockSupported,
  wakeLockActive,
  motionStatus,
  gpsState,
  gpsSuggestion,
  onConfirmGpsLap,
  onDismissGpsLap,
  onMotionDenied,
}: CounterAssistPanelProps) {
  const { t, lang } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const wakeLockEnabled = useCounterSessionStore((s) => s.wakeLockEnabled);
  const motionEnabled = useCounterSessionStore((s) => s.motionEnabled);
  const gpsEnabled = useCounterSessionStore((s) => s.gpsEnabled);
  const gpsAutoCount = useCounterSessionStore((s) => s.gpsAutoCount);
  const tapGuardEnabled = useCounterSessionStore((s) => s.tapGuardEnabled);

  const startTimer = useCounterSessionStore((s) => s.startTimer);
  const pauseTimer = useCounterSessionStore((s) => s.pauseTimer);
  const setWakeLockEnabled = useCounterSessionStore((s) => s.setWakeLockEnabled);
  const setMotionEnabled = useCounterSessionStore((s) => s.setMotionEnabled);
  const setGpsEnabled = useCounterSessionStore((s) => s.setGpsEnabled);
  const setGpsAutoCount = useCounterSessionStore((s) => s.setGpsAutoCount);
  const setTapGuardEnabled = useCounterSessionStore((s) => s.setTapGuardEnabled);

  useEffect(() => {
    setNow(Date.now());
    if (!session.running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [session.running, session.startedAt, session.accumulatedMs]);

  const elapsedMs = computeElapsedMs(session, now);
  const currentLapMs = Math.max(0, elapsedMs - session.currentLapStartMs);
  const avgMs = averageLapMs(session.lapDurationsMs);
  const estMeters = estimateDistanceMeters(session.steps);

  const toggleTimer = () => {
    if (session.running) {
      pauseTimer(mode);
    } else {
      startTimer(mode);
    }
  };

  const handleToggleMotion = async (checked: boolean) => {
    if (!checked) {
      setMotionEnabled(false);
      return;
    }
    const perm = await requestMotionPermission();
    if (perm === "granted") {
      setMotionEnabled(true);
    } else {
      setMotionEnabled(false);
      onMotionDenied();
    }
  };

  const gpsStatusText = (() => {
    if (!gpsEnabled) return null;
    switch (gpsState.status) {
      case "unsupported":
        return t("counter.gps.status.unsupported");
      case "denied":
        return t("counter.gps.status.denied");
      case "locating":
      case "idle":
        return t("counter.gps.status.locating");
      case "low_accuracy":
        return t("counter.gps.status.lowAccuracy", { acc: gpsState.accuracyM });
      case "out_of_range":
        return t("counter.gps.status.outOfRange", {
          dist: formatDistanceLabel(gpsState.distanceM, lang),
          acc: gpsState.accuracyM,
        });
      case "active":
        return t(mode === "tawaf" ? "counter.gps.status.activeTawaf" : "counter.gps.status.activeSai", {
          dist: gpsState.distanceM,
          acc: gpsState.accuracyM,
        });
    }
  })();

  const timerActionLabel = session.running
    ? t("counter.timer.pause")
    : elapsedMs > 0
      ? t("counter.timer.resume")
      : t("counter.timer.start");

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface/85 p-3.5 shadow-card">
      {/* Compact live telemetry row: always visible without crowding the main +1 disc. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-caption text-text-muted">{t("counter.timer.total")}</p>
            <p className="text-h3 font-strong tnum text-text">
              <span dir="ltr">{hydrated ? formatDuration(elapsedMs) : "00:00"}</span>
            </p>
          </div>
          <div className="h-7 w-px bg-line" aria-hidden />
          <div>
            <p className="text-caption text-text-muted">{t("counter.timer.lap")}</p>
            <p className="text-label font-strong tnum text-text-muted">
              <span dir="ltr">{hydrated ? formatDuration(currentLapMs) : "00:00"}</span>
            </p>
          </div>
          {(motionEnabled || session.steps > 0) && hydrated ? (
            <>
              <div className="h-7 w-px bg-line" aria-hidden />
              <div>
                <p className="text-caption text-text-muted">{t("counter.steps.count", { steps: session.steps })}</p>
                <p className="text-label font-strong tnum text-text-muted">
                  <span dir="ltr">{t("counter.steps.distance", { meters: estMeters })}</span>
                </p>
              </div>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hydrated}
            onClick={toggleTimer}
            className={cn(
              "inline-flex min-h-touch items-center gap-1.5 rounded-full border px-3 text-caption font-strong transition-colors duration-fast disabled:opacity-45",
              session.running
                ? "border-border bg-surface-tint text-text"
                : "border-primary/30 bg-primary-soft text-primary-ink",
            )}
          >
            {session.running ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
            <span>{timerActionLabel}</span>
          </button>

          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex min-h-touch items-center gap-1 rounded-full border border-line bg-surface px-3 text-caption font-strong text-text-muted transition-colors duration-fast hover:text-text"
          >
            <span>{t("counter.assist.title")}</span>
            {expanded ? <ChevronUp className="size-3.5" aria-hidden /> : <ChevronDown className="size-3.5" aria-hidden />}
          </button>
        </div>
      </div>

      {/* GPS lap prompt when a full loop/trip was detected in assist mode. */}
      {gpsSuggestion ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gold bg-gold-soft px-3 py-2.5 text-gold-ink">
          <div className="flex items-center gap-2 text-bodysm font-strong">
            <Compass className="size-4 shrink-0" aria-hidden />
            <span>{t("counter.gps.suggestTitle")}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onConfirmGpsLap}
              className="min-h-touch rounded-full bg-primary px-3.5 text-caption font-strong text-primary-foreground"
            >
              {t("counter.gps.suggestConfirm")}
            </button>
            <button
              type="button"
              onClick={onDismissGpsLap}
              className="min-h-touch rounded-full border border-border bg-surface px-3 text-caption text-text"
            >
              {t("counter.gps.suggestDismiss")}
            </button>
          </div>
        </div>
      ) : null}

      {/* Compact live GPS status line when active even while collapsed. */}
      {!expanded && gpsEnabled && gpsStatusText ? (
        <p className="flex items-center gap-1.5 text-caption text-text-muted">
          <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span>{gpsStatusText}</span>
        </p>
      ) : null}

      {/* Expanded controls: Lap history + Wake Lock + Step Counter + GPS Assist. */}
      {expanded ? (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          {session.lapDurationsMs.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-caption text-text-muted">
                <span>{t("counter.timer.lapsTitle")}</span>
                {avgMs !== null ? (
                  <span className="tnum" dir="ltr">
                    {t("counter.timer.avg")}: {formatDuration(avgMs)}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {session.lapDurationsMs.map((lapMs, idx) => (
                  <span
                    key={`${idx}-${lapMs}`}
                    dir="ltr"
                    className="rounded-full border border-line bg-surface-tint px-2.5 py-0.5 text-caption tnum text-text"
                  >
                    {t("counter.timer.lapItem", { n: idx + 1, time: formatDuration(lapMs) })}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Wake Lock toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Smartphone className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
              <div>
                <p className="text-bodysm font-strong text-text">{t("counter.wakelock.label")}</p>
                <p className="text-caption text-text-muted">
                  {!wakeLockSupported
                    ? t("counter.wakelock.unsupported")
                    : wakeLockActive
                      ? t("counter.wakelock.active")
                      : t("counter.wakelock.desc")}
                </p>
              </div>
            </div>
            <Switch
              aria-label={t("counter.wakelock.label")}
              checked={wakeLockEnabled}
              disabled={!hydrated || !wakeLockSupported}
              onCheckedChange={setWakeLockEnabled}
            />
          </div>

          {/* Accidental Double-Tap Guard toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
              <div>
                <p className="text-bodysm font-strong text-text">{t("counter.tapGuard.label")}</p>
                <p className="text-caption text-text-muted">{t("counter.tapGuard.desc")}</p>
              </div>
            </div>
            <Switch
              aria-label={t("counter.tapGuard.label")}
              checked={tapGuardEnabled}
              disabled={!hydrated}
              onCheckedChange={setTapGuardEnabled}
            />
          </div>

          {/* Step Counter toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Footprints className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
              <div>
                <p className="text-bodysm font-strong text-text">{t("counter.steps.label")}</p>
                <p className="text-caption text-text-muted">
                  {motionStatus === "unsupported"
                    ? t("counter.steps.status.unsupported")
                    : motionStatus === "denied"
                      ? t("counter.steps.status.denied")
                      : motionStatus === "active"
                        ? t("counter.steps.status.active")
                        : t("counter.steps.desc")}
                </p>
              </div>
            </div>
            <Switch
              aria-label={t("counter.steps.label")}
              checked={motionEnabled}
              disabled={!hydrated || motionStatus === "unsupported"}
              onCheckedChange={(checked) => void handleToggleMotion(checked)}
            />
          </div>

          {/* GPS Assist toggle */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
                <div>
                  <p className="text-bodysm font-strong text-text">{t("counter.gps.label")}</p>
                  <p className="text-caption text-text-muted">{gpsStatusText ?? t("counter.gps.desc")}</p>
                </div>
              </div>
              <Switch
                aria-label={t("counter.gps.label")}
                checked={gpsEnabled}
                disabled={!hydrated}
                onCheckedChange={setGpsEnabled}
              />
            </div>

            {gpsEnabled && gpsState.status === "active" ? (
              <div className="flex flex-col gap-1 ps-6">
                <div className="flex items-center justify-between text-caption text-text-muted">
                  <span>{t("counter.gps.progress", { pct: gpsState.progressPct })}</span>
                  {session.gpsDistanceM > 0 ? (
                    <span className="tnum" dir="ltr">
                      {formatDistanceLabel(session.gpsDistanceM, lang)}
                    </span>
                  ) : null}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tint">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-fast"
                    style={{ width: `${gpsState.progressPct}%` }}
                  />
                </div>
              </div>
            ) : null}

            {gpsEnabled ? (
              <div className="flex items-center justify-between gap-3 rounded-md bg-surface-tint px-3 py-2 ps-6">
                <div>
                  <p className="text-caption font-strong text-text">{t("counter.gps.autoCount")}</p>
                  <p className="text-caption text-text-muted">{t("counter.gps.autoCountNote")}</p>
                </div>
                <Switch
                  aria-label={t("counter.gps.autoCount")}
                  checked={gpsAutoCount}
                  disabled={!hydrated}
                  onCheckedChange={setGpsAutoCount}
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
