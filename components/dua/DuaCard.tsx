"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { ArabicText } from "@/components/dua/ArabicText";
import { DuaBookmarkButton } from "@/components/dua/DuaBookmarkButton";
import { SITUATION_LABEL } from "@/components/dua/SituationChips";
import { duaAttribution, duaTitle, duaTranslation, duaTransliteration, pendingLangNameKey, toContentLang } from "@/lib/content";
import { highlightSegments, normalizeQuery } from "@/lib/search";
import type { Dua } from "@/lib/schemas";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export type DuaCardProps = { dua: Dua; query?: string; className?: string };

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightSegments(text, query).map((segment, index) =>
        segment.match ? (
          <mark key={index} className="rounded-xs bg-highlight px-0.5 text-text">{segment.text}</mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Du'a row: title and situation as editorial metadata, Arabic as the visual centre.
 *
 * The Arabic is clamped to two lines so the list stays scannable, but a clamped recitation is a
 * dead end for the person who came here to read it: an always-available "read in full" control
 * expands the row in place (the detail page is still one tap away through the link). The toggle is
 * a real button with `aria-expanded`, and it sits outside the link so neither target nests the other.
 */
export function DuaCard({ dua, query = "", className }: DuaCardProps) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = duaTitle(dua, contentLang);
  const translation = duaTranslation(dua, contentLang);
  const transliteration = duaTransliteration(dua);
  const attribution = duaAttribution(dua, contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const [expanded, setExpanded] = useState(false);

  const needle = normalizeQuery(query);
  const titleMatches = needle.length > 0 && title.value.toLowerCase().includes(needle);
  const translationMatches = needle.length > 0 && translation.value.toLowerCase().includes(needle);
  const showSnippet = translationMatches && !titleMatches;

  return (
    <article
      data-testid="dua-card"
      data-dua={dua.id}
      className={cn(
        "group relative overflow-hidden rounded-lg border bg-surface shadow-card card-lift",
        expanded ? "border-primary" : "border-line",
        className,
      )}
    >
      <Link href={routes.duaLibrary(dua.id)} className="block p-5 pe-12">
        <span
          aria-hidden
          className="absolute end-4 top-4 grid size-8 place-items-center rounded-full bg-primary-soft text-primary-ink transition-transform duration-fast group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
        >
          <ArrowUpRight className="size-4 rtl:-scale-x-100" />
        </span>
        <h3 className="pe-7 text-label font-strong text-text">
          <Marked text={title.value} query={query} />
        </h3>
        <p className="mt-1 text-caption text-text-muted">
          {dua.situations.map((situation) => t(SITUATION_LABEL[situation])).join(" · ")}
        </p>
        <div className="mt-3 rounded-sm border border-primary/10 bg-[linear-gradient(120deg,var(--c-primary-soft)_0%,var(--c-surface-tint)_72%,transparent_100%)] px-4 py-3">
          <ArabicText className={expanded ? "overflow-hidden" : "line-clamp-2 overflow-hidden"}>{dua.arabic}</ArabicText>
          {transliteration ? (
            <>
              <h4 className="mt-2 border-t border-line/60 pt-2 text-caption font-strong uppercase tracking-label text-text-muted">
                {t("dua.transliteration")}
              </h4>
              <p data-testid="dua-transliteration" lang="th" className="mt-1 text-bodysm text-text-soft text-pretty">
                {transliteration}
              </p>
            </>
          ) : null}
        </div>
        {attribution ? (
          <p data-testid="dua-attribution" className="mt-2 text-caption text-text-muted">
            <Marked text={attribution} query={query} />
          </p>
        ) : null}
        {title.pending && pendingKey ? (
          <p className="mt-2 text-caption text-text-muted">{t("sys.content.pending", { lang: t(pendingKey) })}</p>
        ) : null}
        {showSnippet ? (
          <p className="mt-2 line-clamp-2 overflow-hidden text-bodysm text-text-soft">
            <Marked text={translation.value} query={query} />
          </p>
        ) : null}
      </Link>
      {expanded ? (
        <div className="px-5 pb-3">
          <p className="max-w-[var(--measure-body)] text-body text-text text-pretty">{translation.value}</p>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 px-5 pb-4">
        <DuaBookmarkButton duaId={dua.id} duaTitle={title.value} />
        {/* No audio gap in v2.1 (D-012): an absent clip says nothing here, so the footer carries
            the bookmark and expand controls. The record-level limitation is stated once on the screen. */}
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          data-testid="dua-expand"
          className="ms-auto inline-flex min-h-touch shrink-0 items-center gap-1 rounded-full px-2 text-caption font-strong text-primary-ink transition-colors duration-fast hover:bg-primary-soft"
        >
          {expanded ? t("dua.collapse") : t("dua.expand")}
          <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-base", expanded && "rotate-180")} />
        </button>
      </div>
    </article>
  );
}
