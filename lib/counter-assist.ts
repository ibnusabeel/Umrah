/**
 * Pure timer, step-detection, and GPS-assist logic for `/counter/`.
 *
 * Kept framework-free so every calculation (elapsed time from timestamps, accelerometer peak
 * detection, and Kaaba/Safa-Marwah geodesic progress) can be unit-tested deterministically.
 */

export type CounterMode = "tawaf" | "sai";

export type GeoPoint = {
  lat: number;
  lng: number;
};

/** WGS84 coordinates inside Masjid al-Haram. */
export const KAABA_CENTER: GeoPoint = { lat: 21.422487, lng: 39.826206 };
export const SAFA_POINT: GeoPoint = { lat: 21.42152, lng: 39.82735 };
export const MARWA_POINT: GeoPoint = { lat: 21.42491, lng: 39.82716 };

/** Maximum GPS horizontal accuracy (m) before a reading is treated as too noisy. */
export const MAX_GPS_ACCURACY_M = 45;
/** Maximum distance from Kaaba center (m) considered inside the Mataf / Haram perimeter. */
export const TAWAF_RANGE_M = 250;
/** Minimum counterclockwise sweep (deg) around the Kaaba to consider one round completed. */
export const TAWAF_LAP_SWEEP_DEG = 335;
/** Maximum distance from the Safa-Marwah corridor (m) considered inside the Masa'a. */
export const SAI_RANGE_M = 300;
/** Default estimated stride length (m) when walking in crowd / ihram. */
export const DEFAULT_STRIDE_M = 0.65;
/** Cooldown window (ms) for optional accidental double-tap guard. */
export const TAP_GUARD_WINDOW_MS = 30_000;

/** Returns true when an increment tap falls within the rapid-tap guard window. */
export function isRapidTap(
  lastIncrementAt: number | null,
  now: number = Date.now(),
  windowMs: number = TAP_GUARD_WINDOW_MS,
): boolean {
  if (lastIncrementAt === null || !Number.isFinite(lastIncrementAt)) return false;
  const diff = now - lastIncrementAt;
  return diff >= 0 && diff < windowMs;
}

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Formats a duration in milliseconds as `MM:SS` or `H:MM:SS` when >= 1 hour. */
export function formatDuration(ms: number): string {
  const safeSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export type TimerSnapshot = {
  startedAt: number | null;
  accumulatedMs: number;
  running: boolean;
};

/** Computes total elapsed ms from persistent timestamps (survives screen lock / tab close). */
export function computeElapsedMs(timer: TimerSnapshot, now: number = Date.now()): number {
  const base = Math.max(0, timer.accumulatedMs);
  if (!timer.running || timer.startedAt === null) return base;
  return base + Math.max(0, now - timer.startedAt);
}

/** Average lap duration in ms, or null when no completed laps exist. */
export function averageLapMs(laps: readonly number[]): number | null {
  if (laps.length === 0) return null;
  const total = laps.reduce((sum, ms) => sum + Math.max(0, ms), 0);
  return Math.round(total / laps.length);
}

/** Estimates walking distance in meters from a step count. */
export function estimateDistanceMeters(steps: number, strideMeters: number = DEFAULT_STRIDE_M): number {
  if (!Number.isFinite(steps) || steps <= 0) return 0;
  return Math.round(steps * strideMeters);
}

/**
 * Lightweight 3-axis accelerometer step detector for `DeviceMotionEvent`.
 *
 * Uses a high-pass residual against an exponential gravity baseline so the phone works in any
 * orientation (held in hand, lanyard, or pocket), gated by a refractory window to reject jitter.
 */
export class StepDetector {
  private baseline: number | null = null;
  private aboveThreshold = false;
  private lastStepAt = 0;

  constructor(
    private readonly thresholdMs2: number = 1.35,
    private readonly minStepIntervalMs: number = 280,
    private readonly maxShockMs2: number = 35,
  ) {}

  reset(): void {
    this.baseline = null;
    this.aboveThreshold = false;
    this.lastStepAt = 0;
  }

  /**
   * Processes one motion sample (`m/s²`) and returns `1` when a step peak completes, else `0`.
   * Pass `includesGravity = false` when reading linear `DeviceMotionEvent.acceleration`.
   */
  sample(x: number, y: number, z: number, timestampMs: number, includesGravity: boolean = true): 0 | 1 {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(timestampMs)) {
      return 0;
    }
    const magnitude = Math.hypot(x, y, z);
    if (magnitude > this.maxShockMs2) return 0;

    if (includesGravity) {
      if (this.baseline === null) {
        this.baseline = magnitude;
        return 0;
      }
      this.baseline = this.baseline * 0.9 + magnitude * 0.1;
    } else {
      this.baseline = 0;
    }

    const delta = includesGravity ? magnitude - this.baseline : magnitude;

    if (!this.aboveThreshold && delta >= this.thresholdMs2) {
      this.aboveThreshold = true;
      return 0;
    }

    if (this.aboveThreshold && delta < this.thresholdMs2 * 0.4) {
      this.aboveThreshold = false;
      if (timestampMs - this.lastStepAt >= this.minStepIntervalMs) {
        this.lastStepAt = timestampMs;
        return 1;
      }
    }

    return 0;
  }
}

/** Great-circle distance in meters between two WGS84 points. */
export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing in degrees [0, 360) from `from` to `to`. */
export function bearingDegrees(from: GeoPoint, to: GeoPoint): number {
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Signed shortest angular difference (-180, 180] from `fromDeg` to `toDeg`. */
export function shortestAngleDelta(fromDeg: number, toDegVal: number): number {
  return ((toDegVal - fromDeg + 540) % 360) - 180;
}

export type GpsReading = GeoPoint & {
  accuracy: number;
};

export type GpsAssistEvaluation = {
  status: "active" | "low_accuracy" | "out_of_range";
  accuracyM: number;
  distanceFromTargetM: number;
  distanceMovedM: number;
  progressPct: number;
  lapCompleted: boolean;
};

/**
 * Tracks counterclockwise angular progress around the Kaaba for Tawaf GPS assist.
 * Ignores noisy fixes (> 45 m accuracy) and readings outside the Haram perimeter (> 250 m).
 */
export class TawafGpsTracker {
  private lastPoint: GeoPoint | null = null;
  private lastBearing: number | null = null;
  private sweptDeg = 0;

  reset(): void {
    this.lastPoint = null;
    this.lastBearing = null;
    this.sweptDeg = 0;
  }

  /** Resets only the current lap sweep while preserving the current anchor point. */
  resetLap(): void {
    this.sweptDeg = 0;
  }

  update(reading: GpsReading): GpsAssistEvaluation {
    const accuracyM = Math.round(reading.accuracy);
    const distanceFromKaaba = Math.round(haversineMeters(KAABA_CENTER, reading));

    if (!Number.isFinite(reading.accuracy) || reading.accuracy > MAX_GPS_ACCURACY_M) {
      return {
        status: "low_accuracy",
        accuracyM,
        distanceFromTargetM: distanceFromKaaba,
        distanceMovedM: 0,
        progressPct: Math.min(99, Math.round((this.sweptDeg / TAWAF_LAP_SWEEP_DEG) * 100)),
        lapCompleted: false,
      };
    }

    if (distanceFromKaaba > TAWAF_RANGE_M) {
      return {
        status: "out_of_range",
        accuracyM,
        distanceFromTargetM: distanceFromKaaba,
        distanceMovedM: 0,
        progressPct: Math.min(99, Math.round((this.sweptDeg / TAWAF_LAP_SWEEP_DEG) * 100)),
        lapCompleted: false,
      };
    }

    const bearing = bearingDegrees(KAABA_CENTER, reading);
    let movedM = 0;

    if (this.lastPoint && this.lastBearing !== null) {
      const stepDist = haversineMeters(this.lastPoint, reading);
      // Ignore tiny jitter (< 2 m) and implausible GPS jumps (> 45 m in one tick).
      if (stepDist >= 2 && stepDist <= 45) {
        movedM = Math.round(stepDist);
        const delta = shortestAngleDelta(this.lastBearing, bearing);
        // Counterclockwise around Kaaba decreases compass bearing from Kaaba center.
        if (delta < 0 && Math.abs(delta) < 90) {
          this.sweptDeg += Math.abs(delta);
        }
      }
    }

    this.lastPoint = { lat: reading.lat, lng: reading.lng };
    this.lastBearing = bearing;

    const lapCompleted = this.sweptDeg >= TAWAF_LAP_SWEEP_DEG;
    if (lapCompleted) {
      this.sweptDeg = 0;
    }

    return {
      status: "active",
      accuracyM,
      distanceFromTargetM: distanceFromKaaba,
      distanceMovedM: movedM,
      progressPct: lapCompleted ? 100 : Math.min(99, Math.round((this.sweptDeg / TAWAF_LAP_SWEEP_DEG) * 100)),
      lapCompleted,
    };
  }
}

/**
 * Projects a GPS point onto the Safa ↔ Marwah corridor (0.0 at Safa, 1.0 at Marwah)
 * and detects arrival at the opposite hill to suggest a completed Sa'i trip.
 */
export class SaiGpsTracker {
  private lastPoint: GeoPoint | null = null;
  private targetEnd: "safa" | "marwa" | null = null;

  reset(): void {
    this.lastPoint = null;
    this.targetEnd = null;
  }

  /** Computes normalized [0, 1] position along Safa -> Marwah in local flat tangent space. */
  private axisRatio(point: GeoPoint): number {
    const midLat = toRad((SAFA_POINT.lat + MARWA_POINT.lat) / 2);
    const scaleX = Math.cos(midLat);
    const ax = (MARWA_POINT.lng - SAFA_POINT.lng) * scaleX;
    const ay = MARWA_POINT.lat - SAFA_POINT.lat;
    const px = (point.lng - SAFA_POINT.lng) * scaleX;
    const py = point.lat - SAFA_POINT.lat;
    const denom = ax * ax + ay * ay;
    if (denom === 0) return 0;
    return Math.max(0, Math.min(1, (px * ax + py * ay) / denom));
  }

  update(reading: GpsReading): GpsAssistEvaluation {
    const accuracyM = Math.round(reading.accuracy);
    const distSafa = haversineMeters(reading, SAFA_POINT);
    const distMarwa = haversineMeters(reading, MARWA_POINT);
    const minDist = Math.round(Math.min(distSafa, distMarwa));

    if (!Number.isFinite(reading.accuracy) || reading.accuracy > MAX_GPS_ACCURACY_M) {
      return {
        status: "low_accuracy",
        accuracyM,
        distanceFromTargetM: minDist,
        distanceMovedM: 0,
        progressPct: 0,
        lapCompleted: false,
      };
    }

    if (distSafa > SAI_RANGE_M && distMarwa > SAI_RANGE_M) {
      return {
        status: "out_of_range",
        accuracyM,
        distanceFromTargetM: minDist,
        distanceMovedM: 0,
        progressPct: 0,
        lapCompleted: false,
      };
    }

    let movedM = 0;
    if (this.lastPoint) {
      const stepDist = haversineMeters(this.lastPoint, reading);
      if (stepDist >= 2 && stepDist <= 45) movedM = Math.round(stepDist);
    }
    this.lastPoint = { lat: reading.lat, lng: reading.lng };

    const ratio = this.axisRatio(reading);
    if (this.targetEnd === null) {
      this.targetEnd = ratio <= 0.5 ? "marwa" : "safa";
    }

    const progressAlongTrip = this.targetEnd === "marwa" ? ratio : 1 - ratio;
    const lapCompleted = this.targetEnd === "marwa" ? ratio >= 0.85 : ratio <= 0.15;

    if (lapCompleted) {
      this.targetEnd = this.targetEnd === "marwa" ? "safa" : "marwa";
    }

    return {
      status: "active",
      accuracyM,
      distanceFromTargetM: Math.round(this.targetEnd === "marwa" ? distMarwa : distSafa),
      distanceMovedM: movedM,
      progressPct: lapCompleted ? 100 : Math.min(99, Math.round(progressAlongTrip * 100)),
      lapCompleted,
    };
  }
}
