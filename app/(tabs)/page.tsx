"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, HeartHandshake, MapPin, MessageCircle, NotebookPen, PlusCircle, ScrollText, Settings, Sparkles, SunMoon, X } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { BrandMark } from "@/components/system/BrandMark";
import { Skeleton } from "@/components/system/Skeleton";
import { BigActionCard } from "@/components/home/BigActionCard";
import { ProgressSummaryCard } from "@/components/home/ProgressSummaryCard";
import { OfflineStrip } from "@/components/home/OfflineStrip";
import { LanguageSwitch } from "@/components/home/LanguageSwitch";
import { useProgressStore } from "@/stores/progress";
import { usePrefsStore } from "@/stores/prefs";
import { useBookmarksStore } from "@/stores/bookmarks";
import { steps } from "@/lib/data";
import { stepTitle, toContentLang } from "@/lib/content";
import { dictionaries, translate, type Lang, type TranslateKey } from "@/lib/i18n";
import { useDelayedFlag } from "@/lib/use-delayed-flag";
import { safeGetItem, safeSetItem } from "@/lib/storage";
import { routes } from "@/lib/routes";

const SELF_NAME_KEY: Record<Lang, TranslateKey> = { th: "lang.th", en: "lang.en", ar: "lang.ar" };
const RIBBON_DISMISSED_KEY = "ub.home.ribbon.dismissed";

export default function HomePage() {
  const { t, lang } = useI18n();
  const setLang = usePrefsStore((s) => s.setLang);
  const hydrated = useProgressStore((s) => s.hydrated);
  const tawaf = useProgressStore((s) => s.tawaf);
  const sai = useProgressStore((s) => s.sai);
  const stepsDoneIds = useProgressStore((s) => s.stepsDone);
  const bookmarksHydrated = useBookmarksStore((s) => s.hydrated);
  const savedDuaCount = useBookmarksStore((s) => s.duaIds.length);
  const showSkeleton = useDelayedFlag(!hydrated, 300);

  const [announcement, setAnnouncement] = useState("");
  const [ribbonDismissed, setRibbonDismissed] = useState(false);

  useEffect(() => {
    if (safeGetItem(RIBBON_DISMISSED_KEY, "session") === "1") setRibbonDismissed(true);
  }, []);

  const contentLang = toContentLang(lang);
  const stepsDone = stepsDoneIds.length;
  const nextIncomplete = steps.find((step) => !stepsDoneIds.includes(step.id));
  const guideStep = nextIncomplete?.stepNo ?? 8;
  const tawafNextTitle = stepTitle(steps[5], contentLang).value;
  const saiNextTitle = stepTitle(steps[7], contentLang).value;
  const anyProgress = tawaf > 0 || sai > 0 || stepsDone > 0;

  const tawafDone = tawaf >= 7;
  const saiDone = sai >= 7;
  const complete = (tawafDone && saiDone) || stepsDone >= 8;
  const showRibbon = complete && !ribbonDismissed;
  const guideHref = complete ? routes.guide("next") : routes.guide(guideStep);

  const counterSubtitle = t("home.card.counter.sub", { n: tawaf, m: sai });

  const changeLanguage = (next: Lang) => {
    setLang(next);
    setAnnouncement(translate(next, "lang.changed", { lang: dictionaries[next][SELF_NAME_KEY[next]] }));
  };

  const dismissRibbon = () => {
    safeSetItem(RIBBON_DISMISSED_KEY, "1", "session");
    setRibbonDismissed(true);
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <header className="flex items-center justify-between gap-2">
        <div className="flex shrink-0 items-center gap-2">
          <BrandMark size="sm" />
          <h1 className="sr-only">Umrah Buddy</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <LanguageSwitch value={lang} onChange={changeLanguage} label={t("lang.label")} />
          <Link
            href={routes.settings}
            aria-label={t("home.settings")}
            className="grid size-11 place-items-center rounded-full border border-border bg-surface text-text shadow-card transition-[translate,background-color] duration-fast hover:bg-surface-tint active:translate-y-px motion-reduce:translate-y-0"
          >
            <Settings aria-hidden className="size-5" />
          </Link>
        </div>
      </header>

      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      {showRibbon ? (
        <div role="status" className="flex items-start gap-3 rounded-lg border border-line-strong bg-primary-soft px-4 py-3 text-primary-ink">
          <p className="min-w-0 flex-1 text-label text-balance">{t("home.complete.ribbon")}</p>
          <Link href={routes.guide(8)} className="shrink-0 whitespace-nowrap text-bodysm font-strong underline underline-offset-2">
            {t("home.complete.ribbonAction")}
          </Link>
          <button
            type="button"
            onClick={dismissRibbon}
            aria-label={t("action.close")}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-overlay/10"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ) : null}

      <div data-reveal>
        <ProgressSummaryCard
          tawaf={tawaf}
          sai={sai}
          stepsDone={stepsDone}
          tawafNextTitle={tawafNextTitle}
          saiNextTitle={saiNextTitle}
          href={guideHref}
          loading={!hydrated}
          showSkeleton={showSkeleton}
        />
      </div>

      <div data-reveal className="grid grid-cols-2 gap-3">
        <BigActionCard
          title={t("home.card.start")}
          subtitle={anyProgress ? t("home.card.start.continue", { n: guideStep }) : undefined}
          icon={Sparkles}
          href={guideHref}
          emphasis="hero"
        />
        <BigActionCard
          title={t("home.card.counter")}
          subtitle={
            !hydrated
              ? showSkeleton
                ? <Skeleton lines={1} />
                : undefined
              : counterSubtitle
          }
          icon={PlusCircle}
          href={routes.counter()}
          emphasis="dark"
        />
        <BigActionCard
          title={t("home.card.dua")}
          subtitle={bookmarksHydrated && savedDuaCount > 0 ? t("home.card.dua.sub", { n: savedDuaCount }) : undefined}
          icon={HeartHandshake}
          href={routes.dua}
        />
        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} />
      </div>

      <div data-reveal className="grid grid-cols-2 gap-3">
        <BigActionCard title={t("home.card.lessons")} icon={BookOpen} href={routes.learn} emphasis="wide" />
        <BigActionCard title={t("home.card.places")} icon={MapPin} href={routes.places} emphasis="wide-alt" />
        {/* S-25: a content page with no tab of its own, so Home is where a pilgrim finds it —
            the funeral prayer is unpredictable timing, the one thing a reader may need without
            having planned for it. Same row shape as the other reference pages. */}
        <BigActionCard
          title={t("home.card.janazah")}
          subtitle={t("home.card.janazah.sub")}
          icon={ScrollText}
          href={routes.janazah}
          emphasis="wide"
        />
        {/* Morning/evening adhkar: a daily habit, not a journey stop. Sits with the reference
            pages so a reader can find it in one tap before Fajr or after 'Asr. */}
        <BigActionCard
          title={t("home.card.adhkar")}
          subtitle={t("home.card.adhkar.sub")}
          icon={SunMoon}
          href={routes.adhkar}
          emphasis="wide-alt"
        />
        {/* Personal notes: kept on this device and never cleared by "reset all progress". */}
        <BigActionCard
          title={t("home.card.notes")}
          subtitle={t("home.card.notes.sub")}
          icon={NotebookPen}
          href={routes.notes}
          emphasis="wide"
        />
      </div>

      <div data-reveal>
        <OfflineStrip className="mt-1" />
      </div>
    </div>
  );
}


