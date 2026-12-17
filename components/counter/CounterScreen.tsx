"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { OfflineChip } from "@/components/system/OfflineChip";
import { ConfirmSheet } from "@/components/system/ConfirmSheet";
import { BigCounterButton } from "@/components/counter/BigCounterButton";
import { CounterDisplay, type CounterMode } from "@/components/counter/CounterDisplay";
import { CounterTabs } from "@/components/counter/CounterTabs";
import { CounterAssistPanel } from "@/components/counter/CounterAssistPanel";
import { CounterCueBanner } from "@/components/counter/CounterCueBanner";
import { CounterDuaDrawer } from "@/components/counter/CounterDuaDrawer";
import { TermText } from "@/components/terms/TermText";
import { useProgressStore } from "@/stores/progress";
import { useCounterSessionStore } from "@/stores/counter-session";
import { counterConfig } from "@/lib/config";
import { decrementOfferable, shouldConfirm } from "@/lib/counter";
import { isRapidTap } from "@/lib/counter-assist";
import { useGpsAssist, useStepSensor, useWakeLock } from "@/lib/use-counter-sensors";
import { useStorageFailure } from "@/lib/use-storage-failure";
import { safeGetItem, safeSetItem } from "@/lib/storage";
import { routes } from "@/lib/routes";

const HINT_SEEN_KEY = "ub.counter.hint.seen";
type PendingConfirm =
  | { kind: "minus"; from: number; to: number }
  | { kind: "reset"; from: number; to: 0 }
  | { kind: "rapidTap"; secondsAgo: number };

/**
 * S-4/S-5 Counter (DESIGN §Screens; SPEC US-3 AC 1-14; WC-2).
 *
 * D-004 `boundariesOnly`: −1 at 7 is not rendered (SPEC.md:175); at 0 it is disabled; 1→0 and
 * 7→6 confirm first; 2..6 decrement immediately and show `counter.minus.info` on first use.
 * Hydration: the number is `-` and +1 taps queue in memory (no store write before rehydration).
 * Storage failure: `counter.storage.notSaved` chip + the global S-22 banner; counting continues.
 */
export function CounterScreen({ initialMode = "tawaf" }: { initialMode?: CounterMode }) {
  const { t } = useI18n();
  const router = useRouter();
  const [mode, setMode] = useState<CounterMode>(initialMode);

  const hydrated = useProgressStore((s) => s.hydrated);
  const tawaf = useProgressStore((s) => s.tawaf);
  const sai = useProgressStore((s) => s.sai);
  const increment = useProgressStore((s) => s.increment);
  const decrement = useProgressStore((s) => s.decrement);
  const resetCounter = useProgressStore((s) => s.resetCounter);

  const session = useCounterSessionStore((s) => s[mode]);
  const wakeLockEnabled = useCounterSessionStore((s) => s.wakeLockEnabled);
  const motionEnabled = useCounterSessionStore((s) => s.motionEnabled);
  const gpsEnabled = useCounterSessionStore((s) => s.gpsEnabled);
  const gpsAutoCount = useCounterSessionStore((s) => s.gpsAutoCount);
  const tapGuardEnabled = useCounterSessionStore((s) => s.tapGuardEnabled);
  const recordLapOnIncrement = useCounterSessionStore((s) => s.recordLapOnIncrement);
  const pauseTimer = useCounterSessionStore((s) => s.pauseTimer);
  const popLastLapOnDecrement = useCounterSessionStore((s) => s.popLastLapOnDecrement);
  const resetSession = useCounterSessionStore((s) => s.resetSession);
  const addSteps = useCounterSessionStore((s) => s.addSteps);
  const addGpsDistance = useCounterSessionStore((s) => s.addGpsDistance);

  const storageFailed = useStorageFailure();
  const minusRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const queue = useRef<Record<CounterMode, number>>({ tawaf: 0, sai: 0 });
  const atCapTimer = useRef<number | undefined>(undefined);

  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [atCap, setAtCap] = useState(false);
  const [minusInfo, setMinusInfo] = useState(false);
  const [counterError, setCounterError] = useState(false);
  const [hintSeen, setHintSeen] = useState(true);
  const [motionDenied, setMotionDenied] = useState(false);
  const [gpsSuggestion, setGpsSuggestion] = useState(false);

  const value = mode === "tawaf" ? tawaf : sai;
  const cap = counterConfig.cap;

  const { supported: wakeLockSupported, active: wakeLockActive } = useWakeLock(wakeLockEnabled);
  const motionStatus = useStepSensor({
    enabled: motionEnabled,
    mode,
    permissionDenied: motionDenied,
    onStep: (activeMode) => addSteps(activeMode, 1),
  });
  const { state: gpsState, resetLap: resetGpsLap } = useGpsAssist({
    enabled: gpsEnabled,
    mode,
    onDistance: (activeMode, meters) => addGpsDistance(activeMode, meters),
    onLapCompleted: (activeMode) => {
      if (useProgressStore.getState()[activeMode] >= cap) return;
      try {
        navigator.vibrate?.([40, 80, 40]);
      } catch {
        // Ignore unsupported haptics.
      }
      if (gpsAutoCount) {
        try {
          const prev = useProgressStore.getState()[activeMode];
          increment(activeMode);
          recordLapOnIncrement(activeMode);
          if (prev + 1 >= cap) pauseTimer(activeMode);
          setGpsSuggestion(false);
        } catch {
          setCounterError(true);
        }
      } else {
        setGpsSuggestion(true);
      }
    },
  });

  useEffect(() => {
    setHintSeen(safeGetItem(HINT_SEEN_KEY, "session") === "1");
  }, []);

  // Apply taps that happened while the store was hydrating. This is the ONLY place a queued tap
  // becomes a write, and it runs only after `onRehydrateStorage` succeeded.
  useEffect(() => {
    if (!hydrated) return;
    const queued = queue.current;
    queue.current = { tawaf: 0, sai: 0 };
    for (let i = 0; i < queued.tawaf; i += 1) increment("tawaf");
    for (let i = 0; i < queued.sai; i += 1) increment("sai");
  }, [hydrated, increment]);

  useEffect(
    () => () => {
      if (atCapTimer.current) window.clearTimeout(atCapTimer.current);
    },
    [],
  );

  const showAtCap = () => {
    setAtCap(true);
    if (atCapTimer.current) window.clearTimeout(atCapTimer.current);
    atCapTimer.current = window.setTimeout(() => setAtCap(false), 4000);
  };

  const rememberHint = () => {
    if (!hintSeen) {
      safeSetItem(HINT_SEEN_KEY, "1", "session");
      setHintSeen(true);
    }
  };

  const vibrate = () => {
    try {
      navigator.vibrate?.(10);
    } catch {
      // NFR-9: unsupported haptics are a silent skip, never an error.
    }
  };

  const applyIncrement = (current: number) => {
    vibrate();
    try {
      increment(mode);
      recordLapOnIncrement(mode);
      if (current + 1 >= cap) pauseTimer(mode);
      setGpsSuggestion(false);
      resetGpsLap();
    } catch {
      setCounterError(true);
    }
  };

  const pressIncrement = () => {
    setCounterError(false);
    rememberHint();
    if (!hydrated) {
      vibrate();
      queue.current[mode] += 1;
      return;
    }
    const current = useProgressStore.getState()[mode];
    if (current >= cap) {
      vibrate();
      showAtCap();
      return;
    }
    if (tapGuardEnabled && current > 0) {
      const lastAt = useCounterSessionStore.getState()[mode].lastIncrementAt;
      const now = Date.now();
      if (isRapidTap(lastAt, now)) {
        setConfirm({ kind: "rapidTap", secondsAgo: Math.max(1, Math.round((now - lastAt!) / 1000)) });
        return;
      }
    }
    applyIncrement(current);
  };

  const applyDecrement = () => {
    try {
      decrement(mode);
      popLastLapOnDecrement(mode);
      setMinusInfo(true);
      setCounterError(false);
    } catch {
      setCounterError(true);
    }
  };

  const pressMinus = () => {
    const current = useProgressStore.getState()[mode];
    if (!decrementOfferable(current)) return;
    if (shouldConfirm(current, counterConfig.confirmPolicy)) {
      setConfirm({ kind: "minus", from: current, to: current - 1 });
      return;
    }
    applyDecrement();
  };

  const pressReset = () => {
    const current = useProgressStore.getState()[mode];
    setConfirm({ kind: "reset", from: current, to: 0 });
  };

  const confirmAction = () => {
    if (!confirm) return;
    if (confirm.kind === "minus") {
      applyDecrement();
    } else if (confirm.kind === "rapidTap") {
      const current = useProgressStore.getState()[mode];
      if (current < cap) applyIncrement(current);
      else showAtCap();
    } else {
      try {
        resetCounter(mode);
        resetSession(mode);
        setGpsSuggestion(false);
        resetGpsLap();
        setMinusInfo(false);
        setCounterError(false);
      } catch {
        setCounterError(true);
      }
    }
    setConfirm(null);
  };

  const changeMode = (next: CounterMode) => {
    if (next === mode) return;
    setMode(next);
    setAtCap(false);
    setMinusInfo(false);
    setGpsSuggestion(false);
    setConfirm(null);
    router.replace(routes.counter(next === "sai" ? "sai" : undefined));
  };

  const liveMessage = hydrated ? t(mode === "sai" ? "counter.live.sai" : "counter.live", { n: value }) : "";
  const incrementAria =
    mode === "sai" ? t("counter.increment.trip") : t("counter.increment.aria", { n: value });
  const decrementAria =
    !decrementOfferable(value)
      ? t("counter.decrement.disabled")
      : mode === "sai"
        ? t("counter.decrement.label.trip")
        : t("counter.decrement.aria", { n: value });

  const confirmTitle =
    confirm?.kind === "reset"
      ? mode === "tawaf"
        ? t("counter.reset.confirm.title")
        : t("counter.reset.confirm.title.sai")
      : confirm?.kind === "rapidTap"
        ? t("counter.tapGuard.confirm.title")
        : t("counter.minus.confirm.title");
  const confirmBody =
    confirm?.kind === "reset"
      ? mode === "tawaf"
        ? t("counter.reset.confirm.body")
        : t("counter.reset.confirm.body.sai")
      : confirm?.kind === "rapidTap"
        ? t("counter.tapGuard.confirm.body", { sec: confirm.secondsAgo })
        : confirm
          ? t("counter.minus.confirm.body", { from: confirm.from, to: confirm.to })
          : "";
  const completionStep = mode === "tawaf" ? 6 : 8;

  return (
    <div className="flex flex-col gap-4 pt-1">
      <AppBar
        titleKey="counter.title"
        subtitle={<TermText text={t(mode === "sai" ? "dua.situation.sai" : "dua.situation.tawaf")} />}
        right={<OfflineChip />}
      />

      <CounterTabs mode={mode} tawaf={hydrated ? tawaf : null} sai={hydrated ? sai : null} onChange={changeMode} />

      <CounterDisplay
        mode={mode}
        value={hydrated ? value : null}
        liveMessage={liveMessage}
        storageFailed={storageFailed}
        hint={hydrated && value === 0 && !hintSeen ? t(mode === "sai" ? "counter.hint.start.sai" : "counter.hint.start") : undefined}
      />

      {counterError ? (
        <p role="status" className="flex flex-wrap items-center gap-2 text-bodysm text-danger">
          {t("counter.error")}
          <button type="button" onClick={() => setCounterError(false)} className="min-h-touch underline underline-offset-2">
            {t("action.retry")}
          </button>
        </p>
      ) : null}

      {atCap ? (
        <p role="status" className="text-center text-bodysm text-gold-ink">
          {t("counter.atCap")}
        </p>
      ) : null}

      <BigCounterButton
        label={t(mode === "sai" ? "counter.increment.trip" : "counter.increment")}
        ariaLabel={incrementAria}
        onPress={pressIncrement}
      />

      <div className="flex items-stretch justify-center gap-2">
        {/* D-008: −1 is offered at every value 1..7 (7 confirms 7→6); only 0 disables it. */}
        <button
          ref={minusRef}
          type="button"
          onClick={pressMinus}
          disabled={!hydrated || !decrementOfferable(value)}
          aria-label={decrementAria}
          className="inline-flex min-h-comfortable min-w-28 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-4 text-label font-strong text-text shadow-card transition-[translate,background-color] duration-fast hover:bg-surface-tint active:translate-y-px disabled:opacity-45 disabled:shadow-none motion-reduce:translate-y-0 sm:flex-none"
        >
          <span className="tnum">{t("counter.decrement")}</span>
          <span className="text-bodysm text-text-muted">
            {t(mode === "sai" ? "counter.decrement.label.trip" : "counter.decrement.label")}
          </span>
        </button>
        <button
          ref={resetRef}
          type="button"
          onClick={pressReset}
          disabled={!hydrated}
          aria-label={mode === "tawaf" ? t("counter.reset.aria") : t("counter.reset.label")}
          className="inline-flex min-h-comfortable min-w-24 flex-1 items-center justify-center rounded-full px-4 text-label font-strong text-text-muted underline-offset-4 transition-colors duration-fast hover:text-text hover:underline disabled:opacity-45 sm:flex-none"
        >
          {t("counter.reset")}
        </button>
      </div>

      {minusInfo ? <p className="text-center text-caption text-text-muted">{t("counter.minus.info")}</p> : null}
      {mode === "sai" ? <p className="text-center text-caption text-text-muted">{t("counter.sai.note")}</p> : null}

      {hydrated ? <CounterCueBanner mode={mode} value={value} cap={cap} /> : null}

      <CounterAssistPanel
        mode={mode}
        hydrated={hydrated}
        session={session}
        wakeLockSupported={wakeLockSupported}
        wakeLockActive={wakeLockActive}
        motionStatus={motionStatus}
        gpsState={gpsState}
        gpsSuggestion={gpsSuggestion}
        onConfirmGpsLap={pressIncrement}
        onDismissGpsLap={() => {
          setGpsSuggestion(false);
          resetGpsLap();
        }}
        onMotionDenied={() => setMotionDenied(true)}
      />

      <CounterDuaDrawer mode={mode} />

      {value === cap && hydrated ? (
        <section className="rounded-lg border border-line-strong bg-primary-soft p-5 text-primary-ink">
          <p className="text-h3">
            {t(mode === "sai" ? "counter.complete.sai.title" : "counter.complete.tawaf.title")}
          </p>
          <p className="mt-1 text-body">{t(mode === "sai" ? "counter.complete.sai.body" : "counter.complete.tawaf.body")}</p>
          <p className="mt-2 text-label">{t(mode === "sai" ? "counter.complete.sai.next" : "counter.complete.tawaf.next")}</p>
          <Link
            href={routes.guide(completionStep)}
            className="mt-3 inline-flex min-h-touch items-center font-strong underline underline-offset-2"
          >
            {t("counter.complete.goStep", { n: completionStep })}
          </Link>
        </section>
      ) : null}

      <ConfirmSheet
        open={confirm !== null}
        title={confirmTitle}
        body={confirmBody}
        confirmLabel={t("action.confirm")}
        cancelLabel={t("action.cancel")}
        destructive={confirm?.kind === "reset"}
        onConfirm={confirmAction}
        onCancel={() => setConfirm(null)}
        returnFocusRef={confirm?.kind === "minus" ? minusRef : confirm?.kind === "reset" ? resetRef : undefined}
      />
    </div>
  );
}


