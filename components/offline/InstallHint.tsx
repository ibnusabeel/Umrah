"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { cn } from "@/lib/utils";

/**
 * Install affordance for S-16 `/more/offline` (T-040; SPEC US-9 AC 1).
 *
 * The manifest + SW make the app installable; this is the visible hint. Chromium fires
 * `beforeinstallprompt`, which we capture and replay from our own button. Browsers that do not
 * offer a programmatic prompt (notably iOS Safari) get the manual "Add to Home Screen" hint.
 * Nothing here requests the network or a third-party host.
 */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const isStandalone = (): boolean => {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    navigatorWithStandalone.standalone === true
  );
};

export function InstallHint({ className }: { className?: string }) {
  const { t } = useI18n();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(isStandalone());
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || installed) {
    return (
      <section
        data-testid="install-hint"
        data-state="installed"
        className={cn("rounded-md bg-primary-soft p-4 text-primary", className)}
      >
        <p className="text-label font-strong">{t("settings.install.installed")}</p>
      </section>
    );
  }

  const install = async () => {
    if (!promptEvent) return;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch {
      // A refused/dismissed prompt leaves the manual hint in place; nothing to recover.
    } finally {
      setPromptEvent(null);
    }
  };

  return (
    <section data-testid="install-hint" data-state={promptEvent ? "available" : "manual"} className={cn("rounded-md border border-line bg-surface p-4 shadow-card", className)}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
          <Smartphone className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-label font-strong text-text">{t("settings.install.title")}</h2>
          <p className="mt-1 text-bodysm text-text-muted">{t("settings.install.body")}</p>
          {promptEvent ? (
            <button
              type="button"
              onClick={install}
              className="mt-3 inline-flex min-h-touch items-center gap-2 rounded-md bg-primary px-4 text-label text-primary-foreground"
            >
              <Download aria-hidden className="size-4" />
              {t("settings.install.action")}
            </button>
          ) : (
            <p data-testid="install-manual" className="mt-2 text-caption text-text-muted">
              {t("settings.install.unavailable")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
