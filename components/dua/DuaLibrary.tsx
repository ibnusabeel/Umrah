"use client";

import { useEffect, useMemo, useState } from "react";
import { Bookmark } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { EmptyState } from "@/components/system/EmptyState";
import { ErrorState } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { DuaCard } from "@/components/dua/DuaCard";
import { DuaSearch } from "@/components/dua/DuaSearch";
import { TermText } from "@/components/terms/TermText";
import { SituationChips, SITUATION_LABEL, type SituationFilter } from "@/components/dua/SituationChips";
import { duas } from "@/lib/data";
import { SITUATION } from "@/lib/schema-primitives";
import { searchDuaIds } from "@/lib/search";
import { routes } from "@/lib/routes";
import { SceneBanner } from "@/components/ui/SceneBanner";
import { useBookmarksStore } from "@/stores/bookmarks";
import { cn } from "@/lib/utils";

/**
 * S-6 Du'a library (T-023; SPEC US-4 AC 1-8; DESIGN rev8).
 *
 * - Default: grouped by situation with counts. Filtered: one group. Search: flat results.
 * - Typing is debounced 150 ms and trimmed; the polite count updates once per debounced query.
 * - Empty states name the query/filter (WC-5) and offer clear/browse - never a blank screen.
 * - Data is bundled, so offline is identical; there is no network path to fail.
 */
const DEBOUNCE_MS = 150;

export function DuaLibrary() {
  const { t } = useI18n();
  const savedDuaIds = useBookmarksStore((state) => state.duaIds);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [situation, setSituation] = useState<SituationFilter>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(input), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [input]);

  const savedSet = useMemo(() => new Set(savedDuaIds), [savedDuaIds]);
  const matchedIds = useMemo(() => new Set(searchDuaIds(query)), [query]);

  const bySaved = useMemo(
    () => (savedOnly ? duas.filter((dua) => savedSet.has(dua.id)) : duas),
    [savedOnly, savedSet],
  );
  const bySituation = useMemo(
    () => (situation === "all" ? bySaved : bySaved.filter((dua) => dua.situations.includes(situation))),
    [bySaved, situation],
  );
  const results = useMemo(
    () => bySituation.filter((dua) => matchedIds.has(dua.id)),
    [bySituation, matchedIds],
  );
  const mustajabGroup = useMemo(
    () => results.filter((dua) => dua.situations.includes("mustajab") && dua.id !== "dua-visit-grave"),
    [results],
  );
  const graveGroup = useMemo(
    () => results.filter((dua) => dua.id === "dua-visit-grave"),
    [results],
  );

  const clearSearch = () => {
    setInput("");
    setQuery("");
  };
  const showAllSaved = () => {
    clearSearch();
    setSituation("all");
  };
  const clearAll = () => {
    clearSearch();
    setSituation("all");
    setSavedOnly(false);
  };

  const trimmed = input.trim();
  const filterLabel = situation === "all" ? "" : t(SITUATION_LABEL[situation]);
  const showCount = query.trim().length > 0 || situation !== "all" || savedOnly;
  const searching = query.trim().length > 0;
  const grouped = situation === "all" && !searching && !savedOnly;

  const renderEmpty = () => {
    if (duas.length === 0) {
      return (
        <EmptyState title={t("dua.empty")} primary={{ label: t("action.retry"), onClick: () => setError(false) }} />
      );
    }

    if (savedOnly && savedDuaIds.length === 0) {
      return (
        <EmptyState
          title={t("dua.bookmark.empty.title")}
          body={t("dua.bookmark.empty.body")}
          primary={{ label: t("dua.bookmark.empty.browse"), onClick: () => setSavedOnly(false) }}
        />
      );
    }

    if (savedOnly) {
      return (
        <EmptyState
          title={t("dua.bookmark.searchEmpty.title")}
          body={t("dua.search.empty.body")}
          primary={{ label: t("dua.bookmark.showSavedAll"), onClick: showAllSaved }}
          secondary={{ label: t("dua.bookmark.empty.browse"), onClick: clearAll }}
        />
      );
    }

    if (trimmed.length > 0 && situation !== "all") {
      return (
        <EmptyState
          title={t("dua.search.empty.withFilter", { query: trimmed, situation: filterLabel })}
          body={t("dua.search.empty.body")}
          primary={{ label: t("dua.search.empty.browse"), onClick: clearAll }}
          secondary={{ label: t("dua.clearSearch"), onClick: clearSearch }}
        />
      );
    }

    if (trimmed.length > 0) {
      return (
        <EmptyState
          title={t("dua.search.empty.title", { query: trimmed })}
          body={t("dua.search.empty.body")}
          primary={{ label: t("dua.clearSearch"), onClick: clearSearch }}
          secondary={{ label: t("dua.search.empty.browse"), onClick: clearAll }}
        />
      );
    }

    // Defensive only: every SITUATION has at least one record (content-integrity X-8).
    return (
      <EmptyState title={t("dua.empty")} primary={{ label: t("action.retry"), onClick: () => setSituation("all") }} />
    );
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="dua.title" back backHref={routes.home} />

      <SceneBanner preset="lantern" arabic="دُعَاء">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.dua")}</p>
      </SceneBanner>


      <DuaSearch value={input} onChange={setInput} onClear={clearSearch} />

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="dua-bookmarks-filter"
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
            {savedDuaIds.length > 0
              ? t("dua.bookmark.filterCount", { n: savedDuaIds.length })
              : t("dua.bookmark.filter")}
          </span>
        </button>
      </div>

      <SituationChips value={situation} onChange={setSituation} />

      <p data-testid="dua-result-count" role="status" aria-live="polite" className="min-h-[1.25rem] text-caption text-text-muted">
        {showCount ? t("dua.results.count", { n: results.length }) : ""}
      </p>

      {error ? (
        <ErrorState
          title={t("dua.error")}
          body={t("sys.error.body")}
          retry={{ label: t("action.retry"), onClick: () => setError(false) }}
          home={{ label: t("sys.error.home"), href: routes.home }}
        />
      ) : !mounted ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : results.length === 0 ? (
        renderEmpty()
      ) : searching ? (
        <div data-testid="dua-group" className="flex flex-col gap-3">
          {situation !== "all" ? (
            <h2 className="text-label font-strong text-text">
              {filterLabel} ({results.length})
            </h2>
          ) : null}
          {results.map((dua) => (
            <DuaCard key={dua.id} dua={dua} query={query} />
          ))}
        </div>
      ) : grouped ? (
        <div className="flex flex-col gap-5">
          {graveGroup.length > 0 ? (
            <section data-testid="dua-group" data-situation="grave">
              <h2 className="mb-2 flex items-center gap-2 text-label font-strong text-text">
                <span aria-hidden className="h-px w-4 shrink-0 bg-gold/60" />
                <TermText as="heading" text={`${t("dua.situation.grave")} (${graveGroup.length})`} />
              </h2>
              <div className="flex flex-col gap-3">
                {graveGroup.map((dua) => (
                  <DuaCard key={`grave-${dua.id}`} dua={dua} />
                ))}
              </div>
            </section>
          ) : null}
          {mustajabGroup.length > 0 ? (
            <section data-testid="dua-group" data-situation="mustajab">
              <h2 className="mb-2 flex items-center gap-2 text-label font-strong text-text">
                <span aria-hidden className="h-px w-4 shrink-0 bg-gold/60" />
                <TermText as="heading" text={`${t(SITUATION_LABEL.mustajab)} (${mustajabGroup.length})`} />
              </h2>
              <div className="flex flex-col gap-3">
                {mustajabGroup.map((dua) => (
                  <DuaCard key={`mustajab-${dua.id}`} dua={dua} />
                ))}
              </div>
            </section>
          ) : null}
          {SITUATION.filter((entry) => entry !== "mustajab").map((entry) => {
            const group = entry === "forgiveness"
              ? results.filter((dua) => dua.situations.includes(entry) && dua.id !== "dua-visit-grave")
              : results.filter((dua) => dua.situations.includes(entry));
            if (group.length === 0) return null;
            return (
              <section key={entry} data-testid="dua-group" data-situation={entry}>
                <h2 className="mb-2 flex items-center gap-2 text-label font-strong text-text">
                  <span aria-hidden className="h-px w-4 shrink-0 bg-gold/60" />
                  <TermText text={`${t(SITUATION_LABEL[entry])} (${group.length})`} as="heading" />
                </h2>
                <div className="flex flex-col gap-3">
                  {group.map((dua) => (
                    <DuaCard key={`${entry}-${dua.id}`} dua={dua} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {situation !== "all" ? (
            <h2 className="text-label font-strong text-text">
              {filterLabel} ({results.length})
            </h2>
          ) : null}
          {results.map((dua) => (
            <DuaCard key={dua.id} dua={dua} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}




