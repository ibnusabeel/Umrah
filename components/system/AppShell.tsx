"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useHydrateStores } from "@/lib/use-hydrate";
import { applyLocale, usePrefsStore } from "@/stores/prefs";
import { dirOf, translate } from "@/lib/i18n";
import { I18nProvider } from "@/components/system/I18nProvider";
import { BottomNav, NavRail, activeTab } from "@/components/system/BottomNav";
import { StorageBanner } from "@/components/system/StorageBanner";
import { ToastHost } from "@/components/system/Toast";
import { RouteAnnouncer } from "@/components/system/RouteAnnouncer";
import { OfflineProvider } from "@/components/system/OfflineProvider";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { BootLoader } from "@/components/system/BootLoader";
import { UpdateBanner } from "@/components/system/UpdateBanner";
import { InstallPopup } from "@/components/offline/InstallPopup";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const TAB_TITLE: Record<string, TranslateKey> = {
  home: "app.name",
  guide: "guide.title",
  counter: "counter.title",
  more: "settings.title",
};

export function AppShell({ children }: { children: ReactNode }) {
  useHydrateStores();
  const pathname = usePathname();
  const hydrated = usePrefsStore((s) => s.hydrated);
  const lang = usePrefsStore((s) => s.lang);
  const theme = usePrefsStore((s) => s.theme);
  const dir = dirOf(lang);

  useEffect(() => {
    if (!hydrated) return;
    const tab = activeTab(pathname) ?? "home";
    applyLocale(lang, theme, translate(lang, TAB_TITLE[tab] ?? "app.name"));
  }, [hydrated, lang, theme, pathname]);

  return (
    <OfflineProvider>
      <I18nProvider lang={lang} dir={dir}>
        <AudioProvider>
          <div className="relative flex min-h-dvh">
            <NavRail />
            <div className="relative flex min-w-0 flex-1 flex-col">
              {/* v3 light: one gold wash at the top edge and one sage wash low on the page. It is
                  flat colour, not a blur — the paper stays paper. Sits under all content, never
                  captures events, and stops short of the dock so the page edge stays crisp. */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_at_86%_-8%,var(--c-gold-soft)_0%,transparent_30%),radial-gradient(ellipse_at_-6%_46%,var(--c-primary-soft)_0%,transparent_26%)] opacity-80"
              />
              <StorageBanner />
              {!hydrated ? <BootLoader /> : null}
              <main
                id="main"
                className={cn(
                  "relative mx-auto w-full max-w-content flex-1 px-gutter pt-2",
                  // The document scrolls on every screen, the guide included: the fixed nav and the
                  // sticky step pager float over the page, so the end of the content needs clearance.
                  "pb-[calc(var(--nav-bar-h)+var(--safe-bottom)+4.5rem)] lg:pb-12",
                  !hydrated && "hidden",
                )}
                aria-busy={!hydrated}
              >
                {children}
              </main>
              <BottomNav />
            </div>
          </div>
          <InstallPopup />
          <UpdateBanner />
          <ToastHost />
          <RouteAnnouncer />
        </AudioProvider>
      </I18nProvider>
    </OfflineProvider>
  );
}
