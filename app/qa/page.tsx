"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/system/I18nProvider";
import { AppBar } from "@/components/system/AppBar";
import { EmptyState } from "@/components/system/EmptyState";
import { ErrorState } from "@/components/system/ErrorState";
import { Skeleton } from "@/components/system/Skeleton";
import { DisclaimerChip } from "@/components/system/DisclaimerChip";
import { CategoryChips, QA_CATEGORY_LABEL, type CategoryFilter } from "@/components/qa/CategoryChips";
import { QaSearch } from "@/components/qa/QaSearch";
import { TermText } from "@/components/terms/TermText";
import { QuestionAccordion } from "@/components/qa/QuestionAccordion";
import { qa } from "@/lib/data";
import { toContentLang } from "@/lib/content";
import { QA_CATEGORY, type QaCategoryId } from "@/lib/schema-primitives";
import { searchQaHits } from "@/lib/search";
import { routes } from "@/lib/routes";
import { SceneBanner } from "@/components/ui/SceneBanner";

/**
 * S-7 Q&A (T-030; SPEC US-5 AC 1–7 + edge cases; DESIGN rev8 S-7).
 *
 * - Exactly four category chips + ทั้งหมด; labels come from the deck so AR is Arabic.
 * - Search spans question AND answer; answer-only hits are tagged `qa.foundInAnswer`.
 * - Single-open accordion: opening another closes the first (parent owns `expandedId`).
 * - Three empty variants name the query and/or category and offer one clear action.
 * - `?cat=` pre-selects a chip; `?q=` also opens that question (Conditions → S-7 deep link).
 * - Data is bundled, so offline is identical and no network path can fail.
 */
const DEBOUNCE_MS = 150;

const QUESTION_BY_ID = new Map(qa.questions.map((question) => [question.id, question]));

const isCategoryId = (value: string | null): value is QaCategoryId =>
  value !== null && (QA_CATEGORY as readonly string[]).includes(value);

function QaSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3 pt-2">
      <Skeleton lines={1} />
      <Skeleton variant="card" className="min-h-[5.5rem]" />
      <Skeleton variant="card" className="min-h-[5.5rem]" />
      <Skeleton variant="card" className="min-h-[5.5rem]" />
    </div>
  );
}

function QaScreen({ catParam, qParam }: { catParam: string | null; qParam: string | null }) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const linkedQuestion = qParam ? QUESTION_BY_ID.get(qParam) : undefined;

  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>(
    linkedQuestion?.categoryId ?? (isCategoryId(catParam) ? catParam : "all"),
  );
  const [expandedId, setExpandedId] = useState<string | null>(linkedQuestion?.id ?? null);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // A Conditions link may arrive while the screen is already mounted (client navigation).
  useEffect(() => {
    if (qParam) {
      const question = QUESTION_BY_ID.get(qParam);
      if (question) {
        setCategory(question.categoryId);
        setExpandedId(question.id);
        return;
      }
    }
    if (isCategoryId(catParam)) setCategory(catParam);
  }, [catParam, qParam]);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(input), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [input]);

  const hits = useMemo(() => searchQaHits(query, contentLang), [query, contentLang]);
  const hitById = useMemo(() => new Map(hits.map((hit) => [hit.id, hit])), [hits]);
  const answerOnlyIds = useMemo(
    () => new Set(hits.filter((hit) => hit.foundInAnswer).map((hit) => hit.id)),
    [hits],
  );
  const results = useMemo(
    () =>
      qa.questions.filter(
        (question) =>
          (category === "all" || question.categoryId === category) && hitById.has(question.id),
      ),
    [category, hitById],
  );

  const clearAll = () => {
    setInput("");
    setQuery("");
    setCategory("all");
    setExpandedId(null);
  };

  const changeCategory = (next: CategoryFilter) => {
    setCategory(next);
    setExpandedId(null);
  };

  const followLink = (targetId: string) => {
    const target = QUESTION_BY_ID.get(targetId);
    if (!target) return;
    setInput("");
    setQuery("");
    setCategory(target.categoryId);
    setExpandedId(target.id);
  };

  const trimmed = input.trim();
  const categoryLabel = category === "all" ? "" : t(QA_CATEGORY_LABEL[category]);
  const emptyTitle =
    trimmed && category !== "all"
      ? t("qa.empty.title.both", { query: trimmed, category: categoryLabel })
      : category !== "all"
        ? t("qa.empty.title.filter", { category: categoryLabel })
        : t("qa.empty.title", { query: trimmed });

  const failed = error || qa.categories.length === 0 || qa.questions.length === 0;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <AppBar titleKey="qa.title" back backHref={routes.home} />

      <SceneBanner preset="star" arabic="سُؤَال">
        <p className="text-bodysm text-brand-ink-soft">{t("scene.qa")}</p>
      </SceneBanner>

      <DisclaimerChip />

      <QaSearch value={input} onChange={setInput} onClear={() => setInput("")} />
      <CategoryChips categories={qa.categories} value={category} onChange={changeCategory} />

      {/* S-7 carries C-25 for the active category term (e.g. ihram). Chips are buttons, so the
          term trigger lives in this heading rather than nested inside one. */}
      {category !== "all" ? (
        <h2 data-testid="qa-category-heading" className="text-label font-strong text-text">
          <TermText text={categoryLabel} as="heading" />
        </h2>
      ) : null}

      {failed ? (
        <ErrorState
          title={t("qa.error")}
          body={t("sys.error.body")}
          retry={{ label: t("action.retry"), onClick: () => setError(false) }}
          home={{ label: t("sys.error.home"), href: routes.home }}
        />
      ) : !mounted ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton variant="card" className="min-h-[5.5rem]" />
          <Skeleton variant="card" className="min-h-[5.5rem]" />
          <Skeleton variant="card" className="min-h-[5.5rem]" />
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          body={t("qa.empty.body")}
          primary={{ label: t("qa.empty.clearFilter"), onClick: clearAll }}
        />
      ) : (
        <QuestionAccordion
          questions={results}
          expandedId={expandedId}
          onToggle={(id) => setExpandedId((current) => (current === id ? null : id))}
          query={query}
          answerOnlyIds={answerOnlyIds}
          onFollowLink={followLink}
        />
      )}
    </div>
  );
}

function QaFromParams() {
  const params = useSearchParams();
  return <QaScreen catParam={params.get("cat")} qParam={params.get("q")} />;
}

/** `/qa/` — S-7 Q&A (T-030). `?cat=` / `?q=` are read inside Suspense for static export. */
export default function QaPage() {
  return (
    <Suspense fallback={<QaSkeleton />}>
      <QaFromParams />
    </Suspense>
  );
}
