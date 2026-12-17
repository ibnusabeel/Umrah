import { beforeEach, describe, expect, it } from "vitest";
import {
  KAABA_CENTER,
  MARWA_POINT,
  SAFA_POINT,
  SaiGpsTracker,
  StepDetector,
  TAP_GUARD_WINDOW_MS,
  TawafGpsTracker,
  averageLapMs,
  computeElapsedMs,
  estimateDistanceMeters,
  formatDuration,
  isRapidTap,
} from "@/lib/counter-assist";
import { salvageCounterSession } from "@/lib/migrations/persist-migrations";
import { emptyModeSession, useCounterSessionStore } from "@/stores/counter-session";

describe("timer and distance helpers", () => {
  it("formats MM:SS and H:MM:SS cleanly", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(65_000)).toBe("01:05");
    expect(formatDuration(3_661_000)).toBe("1:01:01");
  });

  it("computes elapsed ms across pause and running timestamps", () => {
    expect(computeElapsedMs({ running: false, startedAt: null, accumulatedMs: 12_000 }, 50_000)).toBe(12_000);
    expect(computeElapsedMs({ running: true, startedAt: 40_000, accumulatedMs: 12_000 }, 55_000)).toBe(27_000);
  });

  it("calculates average lap duration and stride distance", () => {
    expect(averageLapMs([])).toBeNull();
    expect(averageLapMs([100_000, 200_000])).toBe(150_000);
    expect(estimateDistanceMeters(100)).toBe(65);
  });
});

describe("StepDetector", () => {
  it("detects walking peaks and ignores stationary noise and refractory double-triggers", () => {
    const detector = new StepDetector();
    // Initialize gravity baseline (~9.8 m/s²)
    expect(detector.sample(0, 0, 9.8, 100)).toBe(0);

    // Step 1: peak then valley
    expect(detector.sample(0, 0, 13.0, 200)).toBe(0);
    expect(detector.sample(0, 0, 9.8, 350)).toBe(1);

    // Too soon (< 280 ms since 350): must not double-count
    expect(detector.sample(0, 0, 13.0, 450)).toBe(0);
    expect(detector.sample(0, 0, 9.8, 550)).toBe(0);

    // Step 2 after refractory period
    expect(detector.sample(0, 0, 13.5, 700)).toBe(0);
    expect(detector.sample(0, 0, 9.8, 860)).toBe(1);

    // Huge drop shock (> 35 m/s²) is rejected
    expect(detector.sample(0, 0, 42.0, 1200)).toBe(0);
  });
});

describe("TawafGpsTracker", () => {
  it("reports out_of_range outside Haram and low_accuracy when accuracy > 45m", () => {
    const tracker = new TawafGpsTracker();
    const bangkok = tracker.update({ lat: 13.7563, lng: 100.5018, accuracy: 10 });
    expect(bangkok.status).toBe("out_of_range");
    expect(bangkok.lapCompleted).toBe(false);

    const noisy = tracker.update({ lat: KAABA_CENTER.lat + 0.0003, lng: KAABA_CENTER.lng, accuracy: 80 });
    expect(noisy.status).toBe("low_accuracy");
  });

  it("detects a counterclockwise round around the Kaaba", () => {
    const tracker = new TawafGpsTracker();
    const radiusDegLat = 0.00035; // ~39 m
    const radiusDegLng = 0.00038;
    let completedCount = 0;

    // Counterclockwise around Kaaba: bearing decreases (or angle in standard math increases CCW)
    for (let deg = 0; deg <= 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const res = tracker.update({
        lat: KAABA_CENTER.lat + radiusDegLat * Math.sin(rad),
        lng: KAABA_CENTER.lng + radiusDegLng * Math.cos(rad),
        accuracy: 8,
      });
      expect(res.status).toBe("active");
      if (res.lapCompleted) completedCount += 1;
    }
    expect(completedCount).toBe(1);
  });
});

describe("SaiGpsTracker", () => {
  it("detects Safa -> Marwah -> Safa trips", () => {
    const tracker = new SaiGpsTracker();
    let laps = 0;

    // Walk from Safa to Marwah
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      const res = tracker.update({
        lat: SAFA_POINT.lat + (MARWA_POINT.lat - SAFA_POINT.lat) * t,
        lng: SAFA_POINT.lng + (MARWA_POINT.lng - SAFA_POINT.lng) * t,
        accuracy: 10,
      });
      expect(res.status).toBe("active");
      if (res.lapCompleted) laps += 1;
    }
    expect(laps).toBe(1);

    // Walk back from Marwah to Safa
    for (let i = 1; i <= 10; i += 1) {
      const t = 1 - i / 10;
      const res = tracker.update({
        lat: SAFA_POINT.lat + (MARWA_POINT.lat - SAFA_POINT.lat) * t,
        lng: SAFA_POINT.lng + (MARWA_POINT.lng - SAFA_POINT.lng) * t,
        accuracy: 10,
      });
      if (res.lapCompleted) laps += 1;
    }
    expect(laps).toBe(2);
  });
});

describe("useCounterSessionStore & salvage", () => {
  beforeEach(() => {
    useCounterSessionStore.setState({
      tawaf: emptyModeSession(),
      sai: emptyModeSession(),
      wakeLockEnabled: false,
      motionEnabled: false,
      gpsEnabled: false,
      gpsAutoCount: false,
      hydrated: true,
    });
  });

  it("tracks timer start, lap recording, decrement pop, and reset", () => {
    const store = useCounterSessionStore.getState();
    store.startTimer("tawaf", 1_000);
    store.recordLapOnIncrement("tawaf", 61_000);
    store.recordLapOnIncrement("tawaf", 131_000);
    store.addSteps("tawaf", 42);
    store.pauseTimer("tawaf", 141_000);

    const after = useCounterSessionStore.getState().tawaf;
    expect(after.running).toBe(false);
    expect(after.accumulatedMs).toBe(140_000);
    expect(after.lapDurationsMs).toEqual([60_000, 70_000]);
    expect(after.steps).toBe(42);

    store.popLastLapOnDecrement("tawaf");
    expect(useCounterSessionStore.getState().tawaf.lapDurationsMs).toEqual([60_000]);

    store.resetSession("tawaf");
    expect(useCounterSessionStore.getState().tawaf).toEqual(emptyModeSession());
  });

  it("salvages corrupt or partial persisted session safely", () => {
    const salvaged = salvageCounterSession({
      tawaf: { startedAt: "bad", accumulatedMs: -5, running: true, lapDurationsMs: [5000, "x"], steps: 12.9 },
      wakeLockEnabled: 1,
    });
    expect(salvaged.tawaf).toEqual({
      startedAt: null,
      accumulatedMs: 0,
      running: false,
      lapDurationsMs: [5000],
      currentLapStartMs: 0,
      steps: 12,
      gpsDistanceM: 0,
      lastIncrementAt: null,
    });
    expect(salvaged.wakeLockEnabled).toBe(true);
    expect(salvaged.tapGuardEnabled).toBe(false);
  });

  it("evaluates rapid-tap guard window accurately", () => {
    expect(isRapidTap(null, 50_000)).toBe(false);
    expect(isRapidTap(40_000, 50_000)).toBe(true);
    expect(isRapidTap(10_000, 10_000 + TAP_GUARD_WINDOW_MS)).toBe(false);
  });
});
