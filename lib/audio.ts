/**
 * Audio lookup helpers (T-021, US-2 AC 7–8, US-4 AC 7 / edge cases).
 *
 * There is exactly ONE `<audio>` element in the app (components/audio/AudioProvider.tsx); this
 * module only resolves a clip id to the manifest row and decides whether a clip is shippable.
 * A missing manifest row means "unavailable" — never a broken play control and never a raw error.
 */
import { audioById } from "./data";
import type { AudioManifestItem } from "./schemas";

export type AudioStatus = "idle" | "loading" | "playing" | "error";

export type AudioClip = Pick<AudioManifestItem, "id" | "src" | "durationSec">;

/** Resolve a clip id (du'a id in v1) to its manifest row. `null` when no cleared clip exists. */
export function getClip(clipId: string | null | undefined): AudioClip | null {
  if (!clipId) return null;
  const item = audioById.get(clipId);
  if (!item) return null;
  return { id: item.id, src: item.src, durationSec: item.durationSec };
}

/** True only when the manifest has a cleared clip for this id. */
export function isAudioAvailable(clipId: string | null | undefined): boolean {
  return getClip(clipId) !== null;
}

/** `m:ss` for the S-6b duration caption. */
export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}
