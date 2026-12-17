"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  SaiGpsTracker,
  StepDetector,
  TawafGpsTracker,
  type CounterMode,
} from "@/lib/counter-assist";

type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: "screen") => Promise<WakeLockSentinelLike>;
  };
};

type DeviceMotionConstructorWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/**
 * Requests motion sensor permission on iOS 13+ synchronously inside a user click gesture.
 * On Android/desktop browsers without `requestPermission`, returns `"granted"` when `DeviceMotionEvent` exists.
 */
export async function requestMotionPermission(): Promise<"granted" | "denied" | "unsupported"> {
  if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") {
    return "unsupported";
  }
  const ctor = DeviceMotionEvent as DeviceMotionConstructorWithPermission;
  if (typeof ctor.requestPermission === "function") {
    try {
      const result = await ctor.requestPermission();
      return result === "granted" ? "granted" : "denied";
    } catch {
      return "denied";
    }
  }
  return "granted";
}

/** Keeps the screen awake while `enabled` is true and the document is visible. */
export function useWakeLock(enabled: boolean): { supported: boolean; active: boolean } {
  const [supported, setSupported] = useState(true);
  const [active, setActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    const nav = typeof navigator !== "undefined" ? (navigator as NavigatorWithWakeLock) : null;
    if (!nav?.wakeLock) {
      setSupported(false);
      setActive(false);
      return;
    }
    setSupported(true);

    let cancelled = false;

    const release = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && !current.released) {
        try {
          await current.release();
        } catch {
          // Ignore release failures when tab is unloading.
        }
      }
      if (!cancelled) setActive(false);
    };

    const acquire = async () => {
      if (!enabled || document.visibilityState !== "visible") return;
      try {
        const sentinel = await nav.wakeLock!.request("screen");
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        setActive(true);
      } catch {
        if (!cancelled) setActive(false);
      }
    };

    if (enabled) {
      void acquire();
    } else {
      void release();
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible" && enabled) {
        void acquire();
      } else {
        setActive(false);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void release();
    };
  }, [enabled]);

  return { supported, active };
}

export type MotionStatus = "idle" | "active" | "unsupported" | "denied";

/** Listens to `devicemotion` when enabled and reports detected walking steps. */
export function useStepSensor({
  enabled,
  mode,
  permissionDenied,
  onStep,
}: {
  enabled: boolean;
  mode: CounterMode;
  permissionDenied: boolean;
  onStep: (mode: CounterMode) => void;
}): MotionStatus {
  const detectorRef = useRef<StepDetector | null>(null);
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  const [status, setStatus] = useState<MotionStatus>("idle");

  useEffect(() => {
    if (permissionDenied) {
      setStatus("denied");
      return;
    }
    if (!enabled) {
      detectorRef.current?.reset();
      setStatus("idle");
      return;
    }
    if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") {
      setStatus("unsupported");
      return;
    }

    if (!detectorRef.current) detectorRef.current = new StepDetector();
    detectorRef.current.reset();
    setStatus("active");

    const onMotion = (event: DeviceMotionEvent) => {
      const linear = event.acceleration;
      const withGravity = event.accelerationIncludingGravity;
      const useLinear =
        linear !== null &&
        linear.x !== null &&
        linear.y !== null &&
        linear.z !== null;

      const source = useLinear ? linear : withGravity;
      if (!source || source.x === null || source.y === null || source.z === null) return;

      const ts = event.timeStamp > 0 ? event.timeStamp : Date.now();
      const detected = detectorRef.current!.sample(source.x, source.y, source.z, ts, !useLinear);
      if (detected === 1) {
        onStepRef.current(mode);
      }
    };

    window.addEventListener("devicemotion", onMotion);
    return () => {
      window.removeEventListener("devicemotion", onMotion);
    };
  }, [enabled, mode, permissionDenied]);

  return status;
}

export type GpsSensorStatus =
  | "idle"
  | "locating"
  | "active"
  | "out_of_range"
  | "low_accuracy"
  | "unsupported"
  | "denied";

export type GpsLiveState = {
  status: GpsSensorStatus;
  accuracyM: number;
  distanceM: number;
  progressPct: number;
};

const INITIAL_GPS: GpsLiveState = {
  status: "idle",
  accuracyM: 0,
  distanceM: 0,
  progressPct: 0,
};

/** Watches `navigator.geolocation` when enabled and evaluates Tawaf/Sa'i progress. */
export function useGpsAssist({
  enabled,
  mode,
  onDistance,
  onLapCompleted,
}: {
  enabled: boolean;
  mode: CounterMode;
  onDistance: (mode: CounterMode, meters: number) => void;
  onLapCompleted: (mode: CounterMode) => void;
}): { state: GpsLiveState; resetLap: () => void } {
  const [state, setState] = useState<GpsLiveState>(INITIAL_GPS);
  const tawafTracker = useRef(new TawafGpsTracker());
  const saiTracker = useRef(new SaiGpsTracker());
  const onDistanceRef = useRef(onDistance);
  const onLapRef = useRef(onLapCompleted);
  onDistanceRef.current = onDistance;
  onLapRef.current = onLapCompleted;

  const resetLap = useCallback(() => {
    tawafTracker.current.resetLap();
    setState((prev) => ({ ...prev, progressPct: 0 }));
  }, []);

  useEffect(() => {
    tawafTracker.current.reset();
    saiTracker.current.reset();

    if (!enabled) {
      setState(INITIAL_GPS);
      return;
    }

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setState({ ...INITIAL_GPS, status: "unsupported" });
      return;
    }

    setState({ ...INITIAL_GPS, status: "locating" });

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const reading = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? 999,
        };
        const result =
          mode === "tawaf" ? tawafTracker.current.update(reading) : saiTracker.current.update(reading);

        if (result.distanceMovedM > 0) {
          onDistanceRef.current(mode, result.distanceMovedM);
        }

        setState({
          status: result.status,
          accuracyM: result.accuracyM,
          distanceM: result.distanceFromTargetM,
          progressPct: result.progressPct,
        });

        if (result.lapCompleted) {
          onLapRef.current(mode);
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setState({ ...INITIAL_GPS, status: "denied" });
        } else {
          setState((prev) => ({ ...prev, status: "locating" }));
        }
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [enabled, mode]);

  return { state, resetLap };
}
