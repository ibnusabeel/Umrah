"use client";

import { Toaster } from "sonner";
import { usePrefsStore } from "@/stores/prefs";

/**
 * C-24 Toast host (DESIGN §Component library). Rendered once by AppShell.
 * Sonner owns exactly one live region for toasts; toasts are never the only path to an action
 * and never used for errors that need a next step. Position and theme follow the UI.
 */
export function ToastHost() {
  const lang = usePrefsStore((s) => s.lang);
  const theme = usePrefsStore((s) => s.theme);
  return (
    <Toaster
      position={lang === "ar" ? "bottom-left" : "bottom-right"}
      theme={theme}
      richColors={false}
      closeButton
      duration={3000}
    />
  );
}
