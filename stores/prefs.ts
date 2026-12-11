import { create } from "zustand";
import { persist } from "zustand/middleware";
import { persistStorage } from "./persist";
import { STORAGE_KEYS } from "@/lib/storage";
import type { Lang } from "@/lib/i18n";
import { dirOf } from "@/lib/i18n";
import { defaultLanguage, defaultTheme } from "@/lib/config";
import { salvagePrefs } from "@/lib/migrations/persist-migrations";

/**
 * `ub.prefs.v1` — language + theme (DATA-MODEL §8.3).
 * Sacrificial by policy: a corrupt prefs write must never touch `ub.progress.v1` (ARCH §Stack
 * choice). This store's persist is bound to its own key only and never calls removeItem on another.
 * The pre-hydration boot script (public/theme-boot.js) reads the same `{ state }` envelope raw.
 */
export type Theme = "system" | "light" | "dark";

export type PrefsState = {
  lang: Lang;
  theme: Theme;
  hydrated: boolean;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
};

/**
 * Applies lang/dir/theme/title to the document — the client-store half of CG-2 (no server locale,
 * DESIGN rev4 note 1). Called on hydrate and on every switch; title comes from the deck so no
 * wrong-language title lingers after a switch.
 */
export function applyLocale(lang: Lang, theme: Theme, title: string): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.lang = lang;
  root.dir = dirOf(lang);
  const prefersDark =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false;
  const dark = theme === "dark" || (theme === "system" && prefersDark);
  root.classList.toggle("dark", dark);
  root.dataset.theme = dark ? "dark" : "light";
  document.title = title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", title);
}

/** Kept for callers that only care about attributes (AppShell hydration). */
export const applyPrefsToDocument = (lang: Lang, theme: Theme) => applyLocale(lang, theme, "Umrah Buddy");

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => ({
      lang: defaultLanguage,
      theme: defaultTheme,
      hydrated: false,
      setLang: (lang) => {
        set({ lang });
        applyPrefsToDocument(lang, get().theme);
      },
      setTheme: (theme) => {
        set({ theme });
        applyPrefsToDocument(get().lang, theme);
      },
    }),
    {
      name: STORAGE_KEYS.prefs,
      version: 1,
      storage: persistStorage(),
      skipHydration: true,
      partialize: (s) => ({ lang: s.lang, theme: s.theme }),
      merge: (persisted, current) => ({ ...current, ...salvagePrefs(persisted) }),
      onRehydrateStorage: () => (state) => {
        usePrefsStore.setState({ hydrated: true });
        if (state) applyPrefsToDocument(state.lang, state.theme);
      },
    },
  ),
);
