"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "umrah-install-popup-dismissed-v1";

function isStandalone() {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function InstallPopup() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [ios, setIOS] = useState(false);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIOS(isIOS());
    if (isStandalone()) {
      setInstalled(true);
      return;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setOpen(false);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Never stack the install prompt on top of an update banner: the sheet's full-screen
    // overlay would swallow every tap on "Update now" and the update would look stuck.
    // Checked when the timer fires, not only here: the banner usually appears later.
    const bannerIsVisible = () => document.querySelector('[data-testid="update-banner"]') !== null;
    const show = () => {
      if (bannerIsVisible()) return;
      timer = setTimeout(() => {
        if (bannerIsVisible()) return;
        setOpen(true);
      }, 1800);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A banner that appears while this popup is already open must win: close the popup.
    const hideForBanner = () => {
      if (bannerIsVisible()) setOpen(false);
    };
    const observer = new MutationObserver(hideForBanner);
    observer.observe(document.body, { childList: true, subtree: true });
    try {
      if (window.localStorage.getItem(DISMISSED_KEY) !== "1") show();
    } catch {
      show();
    }
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const dismiss = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // The popup can still be dismissed when storage is unavailable.
    }
  };

  const install = async () => {
    if (!promptEvent) return;
    const event = promptEvent;
    setPromptEvent(null);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setOpen(false);
      }
    } catch {
      // Keep the iOS/manual path available if the native prompt is unavailable.
    }
  };

  if (!open || installed) return null;

  return (
    <div
      className="fixed inset-0 z-[var(--z-sheet)] grid place-items-end bg-overlay p-gutter sm:place-items-center"
      onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-popup-title"
        data-testid="install-popup"
        className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-sheet sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
            <Smartphone className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="install-popup-title" className="text-h3 text-text">{t("install.popup.title")}</h2>
            <p className="mt-1 text-bodysm text-text-muted">{t("install.popup.body")}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={dismiss}
            aria-label={t("install.popup.close")}
            className="grid size-10 shrink-0 place-items-center rounded-md text-text-muted hover:bg-surface-tint"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        {ios ? (
          <div className="mt-5 rounded-lg border border-line bg-bg p-4">
            <h3 className="flex items-center gap-2 text-label text-text">
              <Share aria-hidden className="size-4 text-primary" />
              {t("install.popup.ios.title")}
            </h3>
            <ol className="mt-3 space-y-3 text-bodysm text-text">
              {["install.popup.ios.step1", "install.popup.ios.step2", "install.popup.ios.step3"].map((key, index) => (
                <li key={key} className="flex gap-3">
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-caption font-strong text-primary">{index + 1}</span>
                  <span>{t(key as "install.popup.ios.step1")}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-caption text-text-muted">{t("install.popup.ios.note")}</p>
          </div>
        ) : promptEvent ? (
          <button type="button" onClick={install} className="mt-5 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground">
            <Download aria-hidden className="size-4" />
            {t("settings.install.action")}
          </button>
        ) : null}

        <button type="button" onClick={dismiss} className="mt-3 min-h-touch w-full rounded-md border border-line bg-surface px-4 text-label text-text">
          {t("install.popup.later")}
        </button>
      </section>
    </div>
  );
}