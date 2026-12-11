"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { AppBar } from "@/components/system/AppBar";
import { useI18n } from "@/components/system/I18nProvider";
import { ArabicText } from "@/components/dua/ArabicText";
import { selectIsMustajabPageBookmarked, useBookmarksStore } from "@/stores/bookmarks";
import {
  duaPages,
  duaStats,
  searchDuaPages,
  type DuaPage,
  type DuaSearchHit,
} from "@/lib/doa-mustajab-reader";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Reader for the hand transcription of "ดุอามุสตาญาบ" (data/doa-mustajab-manual.json).
 *
 * Only du'a material is rendered: the OCR machine text, the imprint metadata and the
 * garbled table of contents are deliberately not shown. Arabic and Thai are displayed
 * side by side as they stand on the printed page, and every page keeps its honest
 * review status (image-checked vs draft).
 */
const DEBOUNCE_MS = 150;
/** PDF page where the Arabic-only appendix starts (printed page 118). */
const APPENDIX_START = 119;
/** From here the printed numbers key Qur'anic verses or hadith items, not du'a numbers. */
const PRINTED_NUMBER_START = 131;

export function MustajabBook() {
  const { t } = useI18n();
  const savedPages = useBookmarksStore((state) => state.mustajabPages);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [openPageNo, setOpenPageNo] = useState<number | null>(null);
  const readerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(input), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [input]);

  const savedSet = useMemo(() => new Set(savedPages), [savedPages]);
  const hits = useMemo(() => searchDuaPages(query), [query]);
  const visibleHits = useMemo(
    () => (savedOnly ? hits.filter((page) => savedSet.has(page.page)) : hits),
    [hits, savedOnly, savedSet],
  );
  const visiblePages = useMemo(
    () => (savedOnly ? duaPages.filter((page) => savedSet.has(page.page)) : duaPages),
    [savedOnly, savedSet],
  );
  const searching = query.trim().length > 0;
  const openIndex = openPageNo === null ? -1 : duaPages.findIndex((page) => page.page === openPageNo);
  const openPage = openIndex >= 0 ? duaPages[openIndex] : undefined;
  const prevPage = openIndex > 0 ? duaPages[openIndex - 1] : undefined;
  const nextPage = openIndex >= 0 && openIndex < duaPages.length - 1 ? duaPages[openIndex + 1] : undefined;

  const openAt = useCallback((pageNo: number) => {
    setOpenPageNo(pageNo);
    setInput("");
    setQuery("");
    window.requestAnimationFrame(() => {
      readerRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }, []);

  useEffect(() => {
    if (openPageNo === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPageNo(null);
      if (event.key === "ArrowLeft") setOpenPageNo((current) => {
        const index = duaPages.findIndex((page) => page.page === current);
        return index > 0 ? duaPages[index - 1].page : current;
      });
      if (event.key === "ArrowRight") setOpenPageNo((current) => {
        const index = duaPages.findIndex((page) => page.page === current);
        return index >= 0 && index < duaPages.length - 1 ? duaPages[index + 1].page : current;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPageNo]);

  return (
    <div className="flex flex-col gap-4 pb-10 pt-2">
      <AppBar titleKey="mustajab.title" back backHref={routes.dua} />

      {openPage ? (
        <DuaPageView
          page={openPage}
          prevPage={prevPage}
          nextPage={nextPage}
          readerRef={readerRef}
          onClose={() => setOpenPageNo(null)}
          onOpen={openAt}
        />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 shadow-card focus-within:border-primary">
              <Search aria-hidden className="size-5 shrink-0 text-text-muted" />
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                type="search"
                placeholder={t("mustajab.search.placeholder")}
                aria-label={t("mustajab.search.label")}
                className="min-h-12 w-full flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-muted"
              />
              {input.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setInput("")}
                  aria-label={t("dua.clearSearch")}
                  className="grid size-9 place-items-center rounded-full text-text-muted hover:bg-surface-tint"
                >
                  <X aria-hidden className="size-4" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                data-testid="mustajab-bookmarks-filter"
                aria-pressed={savedOnly}
                onClick={() => setSavedOnly((prev) => !prev)}
                className={cn(
                  "inline-flex min-h-touch shrink-0 items-center gap-2 rounded-full border px-4 text-bodysm font-strong transition-[transform,background-color,border-color,color] duration-fast active:scale-[.97] motion-reduce:transform-none",
                  savedOnly
                    ? "border-gold bg-gold-soft text-gold-ink shadow-card"
                    : "border-line bg-surface text-text-soft hover:border-line-strong hover:text-text",
                )}
              >
                <Bookmark aria-hidden className={cn("size-4 shrink-0", savedOnly && "fill-current")} />
                <span>
                  {savedPages.length > 0
                    ? t("dua.bookmark.filterCount", { n: savedPages.length })
                    : t("dua.bookmark.filter")}
                </span>
              </button>
              <p role="status" aria-live="polite" className="min-h-[1.25rem] px-1 text-caption text-text-muted">
                {searching ? t("mustajab.search.count", { n: visibleHits.length }) : t("mustajab.index.hint")}
              </p>
            </div>
          </div>

          {searching ? (
            visibleHits.length === 0 ? (
              <p className="rounded-xl border border-line bg-surface p-4 text-body text-text-muted">
                {savedOnly && savedPages.length === 0
                  ? t("mustajab.bookmark.empty")
                  : t("mustajab.search.empty", { query: input.trim() })}
              </p>
            ) : (
              <PageList pages={visibleHits} labels={t} savedSet={savedSet} onOpen={openAt} />
            )
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-label font-strong text-text">{t("mustajab.index")}</h2>
                <span className="text-caption text-text-muted">{t("mustajab.pages", { n: visiblePages.length })}</span>
              </div>
              {visiblePages.length === 0 ? (
                <p className="rounded-xl border border-line bg-surface p-4 text-body text-text-muted">
                  {t("mustajab.bookmark.empty")}
                </p>
              ) : (
                <PageList pages={visiblePages} labels={t} savedSet={savedSet} onOpen={openAt} />
              )}
              <Link
                href={routes.dua}
                className="mt-2 inline-flex min-h-11 items-center text-label font-strong text-primary underline-offset-4 hover:underline"
              >
                {t("mustajab.backToLibrary")}
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AppendixHeader() {
  const { t } = useI18n();
  return (
    <div className="bg-gold-soft px-4 py-3">
      <p className="text-label font-strong text-gold-ink">{t("mustajab.appendix")}</p>
      <p className="mt-0.5 text-caption text-gold-ink/80">{t("mustajab.appendix.note")}</p>
    </div>
  );
}

function StatusDot({ status }: { status: DuaPage["status"] }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-1.5 shrink-0 rounded-full", status === "image-checked" ? "bg-primary" : "bg-gold")}
    />
  );
}

type PageListItem = DuaPage | DuaSearchHit;
type Translate = ReturnType<typeof useI18n>["t"];

function PageList({
  pages,
  labels,
  savedSet,
  onOpen,
}: {
  pages: PageListItem[];
  labels: ReturnType<typeof useI18n>["t"];
  savedSet: ReadonlySet<number>;
  onOpen: (page: number) => void;
}) {
  const appendixStart = pages.findIndex((page) => page.page >= APPENDIX_START);

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      {pages.map((page, index) => {
        const isSaved = savedSet.has(page.page);
        return (
          <li key={page.page}>
            {index === appendixStart ? <AppendixHeader /> : null}
            <button
              type="button"
              onClick={() => onOpen(page.page)}
              className="flex w-full items-start gap-3 px-4 py-3 text-start transition-colors duration-fast hover:bg-surface-tint"
            >
              <span className="min-w-0 flex-1">
                {page.title ? (
                  <span className="block line-clamp-2 text-label font-strong text-text">{page.title}</span>
                ) : null}
                {page.preview ? (
                  <span
                    dir={page.previewIsArabic ? "rtl" : "ltr"}
                    lang={page.previewIsArabic ? "ar" : "th"}
                    className={cn(
                      "block text-text",
                      page.previewIsArabic ? "text-start text-bodysm" : "text-bodysm text-text-soft",
                      page.title ? "mt-0.5 line-clamp-1 text-caption text-text-muted" : "line-clamp-2",
                    )}
                  >
                    {page.preview}
                  </span>
                ) : null}
                <span className="mt-1 flex items-center gap-1.5 text-caption text-text-muted">
                  <StatusDot status={page.status} />
                  {labels("mustajab.page", { n: page.label })}
                  <span aria-hidden>·</span>
                  {page.status === "image-checked" ? labels("mustajab.badge.checked") : labels("mustajab.badge.draft")}
                  {!page.hasThai ? <span>· {labels("mustajab.arabicOnly.short")}</span> : null}
                </span>
              </span>
              {isSaved ? <Bookmark aria-hidden className="mt-1 size-4 shrink-0 fill-current text-gold-ink" /> : null}
              <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-text-muted" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function DuaPageView({
  page,
  prevPage,
  nextPage,
  readerRef,
  onClose,
  onOpen,
}: {
  page: DuaPage;
  prevPage: DuaPage | undefined;
  nextPage: DuaPage | undefined;
  readerRef: RefObject<HTMLDivElement>;
  onClose: () => void;
  onOpen: (page: number) => void;
}) {
  const { t } = useI18n();
  const saved = useBookmarksStore(selectIsMustajabPageBookmarked(page.page));
  const toggleMustajabPage = useBookmarksStore((state) => state.toggleMustajabPage);

  return (
    <div ref={readerRef} className="flex flex-col gap-4">
      <div className="sticky top-[var(--sticky-bar-h)] z-10 flex items-center gap-2 rounded-xl border border-line bg-surface p-2 shadow-card">
        <button
          type="button"
          onClick={() => prevPage && onOpen(prevPage.page)}
          disabled={!prevPage}
          aria-label={t("mustajab.prev")}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-text transition-colors duration-fast hover:bg-surface-tint disabled:opacity-40"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <p className="min-w-0 flex-1 text-center">
          <span className="block truncate text-label font-strong text-text">
            {page.title ?? t("mustajab.page", { n: page.label })}
          </span>
          <span className="mt-0.5 block text-caption font-regular text-text-muted">
            {Number(page.label) === page.page
              ? t("mustajab.page", { n: page.label })
              : `${t("mustajab.page", { n: page.label })} · ${t("mustajab.pdfPage", { n: page.page })}`}
          </span>
        </p>
        <button
          type="button"
          onClick={() => nextPage && onOpen(nextPage.page)}
          disabled={!nextPage}
          aria-label={t("mustajab.next")}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-text transition-colors duration-fast hover:bg-surface-tint disabled:opacity-40"
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          data-testid="mustajab-page-bookmark"
          aria-pressed={saved}
          aria-label={
            saved
              ? t("mustajab.bookmark.aria.remove", { n: page.label })
              : t("mustajab.bookmark.aria.add", { n: page.label })
          }
          onClick={() => toggleMustajabPage(page.page)}
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full border transition-colors duration-fast",
            saved
              ? "border-gold bg-gold-soft text-gold-ink"
              : "border-line bg-surface text-text hover:bg-surface-tint",
          )}
        >
          <Bookmark aria-hidden className={cn("size-5", saved && "fill-current")} />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("mustajab.close")}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-text transition-colors duration-fast hover:bg-surface-tint"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      <article className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-2.5">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-strong",
              page.status === "image-checked" ? "bg-primary-soft text-primary-ink" : "bg-gold-soft text-gold-ink",
            )}
          >
            <StatusDot status={page.status} />
            {page.status === "image-checked" ? t("mustajab.badge.checked") : t("mustajab.badge.draft")}
          </span>
          <span className="text-caption text-text-muted">{t("mustajab.pageOf", { n: page.page, total: duaStats.total })}</span>
        </div>

        <div className="px-5 py-6 sm:px-7">
          {page.hasArabic ? (
            <div className="flex flex-col gap-4">
              {page.arabicBlocks.map((block, index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  {block.num !== null ? (
                    <p className="text-caption font-strong tracking-wide text-gold-ink">
                      {page.page >= PRINTED_NUMBER_START
                        ? t("mustajab.printedOne", { n: block.num })
                        : t("mustajab.duaOne", { n: block.num })}
                    </p>
                  ) : null}
                  <ArabicText size="detail" className="text-text">
                    {block.text}
                  </ArabicText>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-caption text-text-muted">{t("mustajab.thaiOnly")}</p>
          )}

          {page.hasArabic && page.hasThai ? (
            <div aria-hidden className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="text-gold">۞</span>
              <span className="h-px flex-1 bg-line" />
            </div>
          ) : null}

          {page.hasThai ? (
            <section aria-label={t("mustajab.translation")}>
              <h2 className="mb-3 text-caption font-strong tracking-wide text-text-muted">{t("mustajab.translation")}</h2>
              <ol className="flex flex-col gap-4">
                {page.entries.map((entry, index) => (
                  <li key={index} className="flex flex-col gap-1.5">
                    <div className="min-w-0">
                      {entry.title ? (
                        <p className="mb-1 text-label font-strong text-text">{entry.title}</p>
                      ) : null}
                      <p lang="th" className="text-reading text-text">
                        {entry.segments.map((segment, segmentIndex) => (
                          <span key={segmentIndex}>
                            {segmentIndex > 0 ? <span aria-hidden className="mx-1.5 text-gold">•</span> : null}
                            {segment}
                          </span>
                        ))}
                      </p>
                      {entry.citation ? (
                        <p className="mt-1.5 border-s-2 border-gold ps-2 text-caption text-text-muted">{entry.citation}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <p className="text-caption text-text-muted">{t("mustajab.arabicOnly")}</p>
          )}
        </div>

        {page.notes.length > 0 || page.provenance ? (
          <details className="group border-t border-line px-5 py-3 sm:px-7">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 text-caption font-strong text-text-muted">
              {t("mustajab.provenanceTitle")}
              <ChevronDown aria-hidden className="size-4 transition-transform duration-fast group-open:rotate-180" />
            </summary>
            <ul className="mt-2 flex flex-col gap-1.5 pb-1">
              {page.provenance ? (
                <li className="text-caption text-text-soft">{page.provenance}</li>
              ) : null}
              {page.notes.map((note) => (
                <li key={note} className="text-caption text-text-muted">
                  {note}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </article>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => prevPage && onOpen(prevPage.page)}
          disabled={!prevPage}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line bg-surface px-3 text-label font-strong text-text transition-colors duration-fast hover:bg-surface-tint disabled:opacity-40"
        >
          <ChevronLeft aria-hidden className="size-4" />
          {t("mustajab.prev")}
        </button>
        <button
          type="button"
          onClick={() => nextPage && onOpen(nextPage.page)}
          disabled={!nextPage}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line bg-surface px-3 text-label font-strong text-text transition-colors duration-fast hover:bg-surface-tint disabled:opacity-40"
        >
          {t("mustajab.next")}
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}