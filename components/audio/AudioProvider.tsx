"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AudioStatus } from "@/lib/audio";

/**
 * T-021 — the app's ONLY `<audio>` element (DESIGN C-9, S-3 audio states, S-6 quick play).
 *
 * One element makes exclusive playback structural: starting B necessarily stops A because there is
 * no second element. The provider also owns the loading→playing→error transitions so every caller
 * renders the same states:
 *   idle → loading (play() called) → playing (media event) | error (rejection/error/1 s timeout)
 *
 * A missing manifest row is resolved by the caller through `lib/audio.ts` and never reaches
 * `play()`; the caller renders the deck's unavailable text instead of a button.
 */
export type AudioContextValue = {
  status: AudioStatus;
  activeClipId: string | null;
  /** True only for the clip that is currently playing. */
  isPlaying: (clipId: string) => boolean;
  /** idle for every clip that is not the active one. */
  statusFor: (clipId: string) => AudioStatus;
  play: (clipId: string, src: string) => void;
  /** Pause the active clip but keep it as the active row (label swaps back to play). */
  pause: () => void;
  /** Hard stop: pause, drop the source, clear the active clip (step change / unmount). */
  stop: () => void;
};

const AudioContext = createContext<AudioContextValue | null>(null);

/** C-9 loading state is a ≤1 s spinner; after that the clip is treated as unavailable. */
const LOADING_TIMEOUT_MS = 1000;

export function AudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadingTimer = useRef<number | undefined>(undefined);
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [status, setStatus] = useState<AudioStatus>("idle");

  const clearLoadingTimer = useCallback(() => {
    if (loadingTimer.current !== undefined) {
      window.clearTimeout(loadingTimer.current);
      loadingTimer.current = undefined;
    }
  }, []);

  const stop = useCallback(() => {
    clearLoadingTimer();
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      // load() aborts the in-flight fetch in every browser; harmless when there is no source.
      try {
        el.load();
      } catch {
        // Never surface a media teardown error to the pilgrim.
      }
    }
    setActiveClipId(null);
    setStatus("idle");
  }, [clearLoadingTimer]);

  const pause = useCallback(() => {
    clearLoadingTimer();
    audioRef.current?.pause();
    setStatus("idle");
  }, [clearLoadingTimer]);

  const play = useCallback(
    (clipId: string, src: string) => {
      const el = audioRef.current;
      if (!el || !src) {
        setActiveClipId(clipId);
        setStatus("error");
        return;
      }
      clearLoadingTimer();
      setActiveClipId(clipId);
      setStatus("loading");
      if (el.getAttribute("src") !== src) el.setAttribute("src", src);
      loadingTimer.current = window.setTimeout(() => {
        // A media file that has not started within 1 s is reported as unavailable, never a
        // spinner that runs forever (DESIGN C-9 "loading (≤1s spinner)").
        setStatus((current) => (current === "loading" ? "error" : current));
      }, LOADING_TIMEOUT_MS);

      try {
        const result = el.play();
        if (result && typeof result.catch === "function") {
          result.catch(() => {
            clearLoadingTimer();
            setStatus("error");
          });
        }
      } catch {
        // Autoplay policy / unsupported codec: the caller renders the unavailable note.
        clearLoadingTimer();
        setStatus("error");
      }
    },
    [clearLoadingTimer],
  );

  useEffect(() => stop, [stop]);

  const value = useMemo<AudioContextValue>(
    () => ({
      status,
      activeClipId,
      isPlaying: (clipId) => activeClipId === clipId && status === "playing",
      statusFor: (clipId) => (activeClipId === clipId ? status : "idle"),
      play,
      pause,
      stop,
    }),
    [status, activeClipId, play, pause, stop],
  );

  return (
    <AudioContext.Provider value={value}>
      {children}
      {/* The single global element. Hidden: C-9 is the only control surface. */}
      <audio
        ref={audioRef}
        preload="none"
        aria-hidden="true"
        className="hidden"
        onPlaying={() => {
          clearLoadingTimer();
          setStatus("playing");
        }}
        onPause={() => {
          // Fired by pause()/stop() and by the browser; only a playing clip can fall back to idle.
          setStatus((current) => (current === "playing" ? "idle" : current));
        }}
        onEnded={() => {
          clearLoadingTimer();
          setStatus("idle");
        }}
        onError={() => {
          clearLoadingTimer();
          setStatus("error");
        }}
      />
    </AudioContext.Provider>
  );
}

/** Safe fallback for unit tests / isolated stories: controls render idle, play is a no-op. */
const FALLBACK: AudioContextValue = {
  status: "idle",
  activeClipId: null,
  isPlaying: () => false,
  statusFor: () => "idle",
  play: () => {},
  pause: () => {},
  stop: () => {},
};

export function useAudio(): AudioContextValue {
  return useContext(AudioContext) ?? FALLBACK;
}
