"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Download, NotebookPen, ScrollText, SunMoon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { BrandMark } from "@/components/system/BrandMark";
import { LanguageSwitch } from "@/components/home/LanguageSwitch";
import { ConfirmSheet } from "@/components/system/ConfirmSheet";
import { usePrefsStore, type Theme } from "@/stores/prefs";
import { usePrepStore } from "@/stores/prep";
import { useProgressStore } from "@/stores/progress";
import { dictionaries, translate, type Lang, type TranslateKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { SanctuaryScene } from "@/components/three/SanctuaryScene";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0";
const THEMES: readonly Theme[] = ["system", "light", "dark"];
const THEME_KEY: Record<Theme, TranslateKey> = { system: "theme.system", light: "theme.light", dark: "theme.dark" };
const SELF_NAME_KEY: Record<Lang, TranslateKey> = { th: "lang.th", en: "lang.en", ar: "lang.ar" };

export function SettingsScreen() {
  const { t, lang } = useI18n();
  const setLang = usePrefsStore((s) => s.setLang);
  const theme = usePrefsStore((s) => s.theme);
  const setTheme = usePrefsStore((s) => s.setTheme);
  const prepStatus = usePrepStore((s) => s.status);
  const resetAllProgress = useProgressStore((s) => s.resetAllProgress);

  const [announcement, setAnnouncement] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const changeLanguage = (next: Lang) => {
    setLang(next);
    setAnnouncement(translate(next, "lang.changed", { lang: dictionaries[next][SELF_NAME_KEY[next]] }));
  };

  const doResetAll = () => {
    resetAllProgress();
    setConfirmReset(false);
    toast(t("settings.resetAll"));
  };

  return (
    <div className="flex flex-col gap-6 pt-1">
      <AppBar titleKey="settings.title" className="-mx-gutter px-gutter" />

      <section className="relative overflow-hidden rounded-lg border border-hairline-gold bg-brand p-5 text-brand-ink shadow-brand">
        <SanctuaryScene preset="arches" quality="band" className="opacity-70" />
        <div aria-hidden className="scene-veil absolute inset-0" />
        <span aria-hidden className="absolute -end-12 -top-14 size-40 rounded-full border border-brand-ring" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-brand-line">
            <span aria-hidden className="relative grid size-8 place-items-center">
              <span className="absolute inset-[8%] rotate-45 rounded-[22%] border-[1.5px] border-brand-ink" />
              <span className="absolute inset-[32%] rounded-full bg-gold" />
            </span>
          </span>
          <div className="min-w-0">
            <p className="font-ui text-caption uppercase tracking-label text-celebrate">Umrah Buddy</p>
            <p className="mt-1 text-label">{t("app.tagline")}</p>
          </div>
        </div>
        <div className="relative mt-5 flex items-center justify-between border-t border-brand-line pt-4 text-caption">
          <span className="text-brand-ink-muted">{t("settings.version", { v: APP_VERSION })}</span>
          <span className="text-brand-ink">{t("settings.about")}</span>
        </div>
      </section>

      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      <section aria-labelledby="settings-lang" className="flex flex-col gap-2 border-b border-line pb-6">
        <h2 id="settings-lang" className="text-caption font-strong uppercase tracking-label text-text-muted">
          {t("settings.section.lang")}
        </h2>
        <div className="grid grid-cols-3 gap-2"><LanguageSwitch value={lang} onChange={changeLanguage} label={t("lang.label")} className="contents" /></div>
      </section>

      <section aria-labelledby="settings-theme" className="flex flex-col gap-3 border-b border-line pb-6">
        <h2 id="settings-theme" className="text-caption font-strong uppercase tracking-label text-text-muted">
          {t("settings.section.theme")}
        </h2>
        <div role="group" aria-label={t("theme.label")} className="grid grid-cols-3 gap-2">
          {THEMES.map((option) => {
            const active = theme === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(option)}
                className={cn(
                  "min-h-touch rounded-full border px-3 text-bodysm font-strong transition-colors duration-fast",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-card"
                    : "border-line bg-surface text-text-soft hover:border-line-strong hover:text-text",
                )}
              >
                {t(THEME_KEY[option])}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="settings-offline" className="flex flex-col gap-3 border-b border-line pb-6">
        <h2 id="settings-offline" className="text-caption font-strong uppercase tracking-label text-text-muted">
          {t("settings.section.offline")}
        </h2>
        {/* The status row is a real link to S-16 (T-040/T-042). Its chevron is visible because the
            row IS navigable; a dimmed chevron on a link is a lie about the affordance. The value
            line carries `role="status"` so a finished prepare-walk is announced in place. */}
        <Link href={routes.offline} data-testid="settings-offline-status" className="flex min-h-touch items-center gap-3 py-1 text-label text-text">
          <span className="min-w-0 flex-1">
            <span className="block">{t("settings.offlineStatus")}</span>
            <span role="status" aria-live="polite" className="mt-1 block text-caption text-text-muted">
              {prepStatus === "ready" ? t("settings.offlineStatus.value.ready") : t("settings.offlineStatus.value.notReady")}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted" />
        </Link>
        <Link href={routes.prepare} data-testid="settings-offline-prepare" className="flex min-h-touch items-center justify-center gap-2 rounded-full border border-primary/50 bg-primary-soft/40 px-4 text-label font-strong text-primary-ink transition-colors duration-fast hover:bg-primary-soft">
          <Download aria-hidden className="size-5" />
          {t("prep.start")}
        </Link>
      </section>

      <section aria-labelledby="settings-content" className="flex flex-col gap-3 border-b border-line pb-6">
        <h2 id="settings-content" className="text-caption font-strong uppercase tracking-label text-text-muted">
          {t("settings.section.content")}
        </h2>
        {/* S-25 entry: a content page that has no tab of its own, so More is where it is discovered. */}
        <Link href={routes.janazah} data-testid="settings-janazah" className="group flex min-h-touch items-center gap-3 py-1 text-label text-text">
          <ScrollText aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block">{t("settings.janazah")}</span>
            <span className="mt-1 block text-caption text-text-muted">{t("settings.janazah.body")}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted transition-transform duration-fast group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
        </Link>
        {/* Morning/evening adhkar — reached from Settings as well as Home, because the habit is
            time-of-day driven and a pilgrim may look for it in either place. */}
        <Link href={routes.adhkar} data-testid="settings-adhkar" className="group flex min-h-touch items-center gap-3 py-1 text-label text-text">
          <SunMoon aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block">{t("settings.adhkar")}</span>
            <span className="mt-1 block text-caption text-text-muted">{t("settings.adhkar.body")}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted transition-transform duration-fast group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
        </Link>
        {/* S-31: the pilgrim's own notes — a personal record, so it lives beside the other
            device-local content and is not part of the journey progress. */}
        <Link href={routes.notes} data-testid="settings-notes" className="group flex min-h-touch items-center gap-3 py-1 text-label text-text">
          <NotebookPen aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block">{t("settings.notes")}</span>
            <span className="mt-1 block text-caption text-text-muted">{t("settings.notes.body")}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted transition-transform duration-fast group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </section>

      <section aria-labelledby="settings-about" className="flex flex-col gap-3 border-b border-line pb-6">
        <h2 id="settings-about" className="text-caption font-strong uppercase tracking-label text-text-muted">
          {t("settings.section.legal")}
        </h2>
        <div>
          <p className="text-label text-text">{t("settings.about")}</p>
          <p className="mt-1 text-bodysm text-text-muted">{t("settings.about.body")}</p>
        </div>
      </section>

      <section aria-labelledby="settings-danger" className="flex flex-col gap-2 pb-2">
        <h2 id="settings-danger" className="sr-only">{t("settings.resetAll")}</h2>
        <button type="button" onClick={() => setConfirmReset(true)} className="flex min-h-primary items-center justify-center gap-2 rounded-full border border-danger/60 px-4 text-label text-danger">
          <Trash2 aria-hidden className="size-5" />
          {t("settings.resetAll")}
        </button>
      </section>

      <ConfirmSheet
        open={confirmReset}
        title={t("settings.resetAll")}
        body={t("settings.resetAll.confirm")}
        confirmLabel={t("action.confirm")}
        cancelLabel={t("action.cancel")}
        destructive
        onConfirm={doResetAll}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}










