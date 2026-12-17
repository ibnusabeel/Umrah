"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { ArabicText } from "@/components/dua/ArabicText";
import { duas, duasById } from "@/lib/data";
import { duaTitle, duaTranslation, duaTransliteration, toContentLang } from "@/lib/content";
import type { CounterMode } from "@/lib/counter-assist";
import { routes } from "@/lib/routes";
import { useBookmarksStore } from "@/stores/bookmarks";
import { cn } from "@/lib/utils";

type DrawerTab = "suggested" | "saved";

/**
 * Collapsible quick-access Du'a drawer inside `/counter/` so pilgrims can read Tawaf / Sa'i
 * supplications or their bookmarked Du'as without leaving the counter screen.
 */
export function CounterDuaDrawer({ mode }: { mode: CounterMode }) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<DrawerTab>("suggested");
  const savedIds = useBookmarksStore((s) => s.duaIds);

  const suggestedDuas = useMemo(
    () => duas.filter((d) => d.situations.includes(mode === "tawaf" ? "tawaf" : "sai")),
    [mode],
  );

  const savedDuas = useMemo(
    () => savedIds.map((id) => duasById.get(id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [savedIds],
  );

  const activeTab: DrawerTab = tab === "saved" && savedDuas.length === 0 ? "suggested" : tab;
  const visibleDuas = activeTab === "saved" ? savedDuas : suggestedDuas;

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface/85 p-3.5 shadow-card">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="flex min-h-touch w-full items-center justify-between gap-2 text-start"
      >
        <span className="flex items-center gap-2 text-bodysm font-strong text-text">
          <BookOpen className="size-4 shrink-0 text-primary" aria-hidden />
          <span>{t("counter.dua.title")}</span>
        </span>
        <span className="flex items-center gap-1.5 text-caption text-text-muted">
          <span>{t("counter.dua.count", { n: suggestedDuas.length })}</span>
          {expanded ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
        </span>
      </button>

      {expanded ? (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          {savedDuas.length > 0 ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTab("suggested")}
                className={cn(
                  "min-h-touch rounded-full border px-3 text-caption font-strong transition-colors duration-fast",
                  activeTab === "suggested"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-line bg-surface text-text-muted hover:text-text",
                )}
              >
                {t("counter.dua.tab.suggested")}
              </button>
              <button
                type="button"
                onClick={() => setTab("saved")}
                className={cn(
                  "min-h-touch rounded-full border px-3 text-caption font-strong transition-colors duration-fast",
                  activeTab === "saved"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-line bg-surface text-text-muted hover:text-text",
                )}
              >
                {t("counter.dua.tab.saved", { n: savedDuas.length })}
              </button>
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            {visibleDuas.map((dua) => {
              const title = duaTitle(dua, contentLang).value;
              const reading = duaTransliteration(dua);
              const meaning = duaTranslation(dua, contentLang).value;
              return (
                <article
                  key={dua.id}
                  className="flex flex-col gap-2 rounded-md border border-line bg-surface-tint/60 p-3"
                >
                  <h3 className="text-label font-strong text-text">{title}</h3>
                  <ArabicText size="card">{dua.arabic}</ArabicText>
                  {reading ? <p className="text-bodysm text-text-muted">{reading}</p> : null}
                  {meaning ? <p className="text-caption text-text-muted">{meaning}</p> : null}
                  <Link
                    href={routes.duaLibrary(dua.id)}
                    className="inline-flex min-h-touch items-center self-start text-caption font-strong text-primary underline underline-offset-2"
                  >
                    {t("counter.dua.openDetail")}
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
