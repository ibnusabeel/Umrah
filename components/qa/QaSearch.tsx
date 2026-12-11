"use client";

import { Search, X } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";

/**
 * C-13 SearchField for Q&A (T-030; DESIGN S-7 / C-13).
 * Visible label (never placeholder-only), 48px tall, labelled clear control. The parent owns the
 * polite result announcement; this component only edits the query.
 *
 * The Q&A copy deck has no dedicated "clear search" string. The existing `dua.clearSearch`
 * ("ล้างคำค้นหา") is the same chrome meaning and is reused rather than inventing copy.
 */
export type QaSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
};

export function QaSearch({ value, onChange, onClear }: QaSearchProps) {
  const { t } = useI18n();
  const id = "qa-search";

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-label text-text">
        {t("qa.search.label")}
      </label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto size-5 text-text-muted" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("qa.search.placeholder")}
          data-testid="qa-search"
          className="min-h-chip w-full rounded-md border border-border bg-surface ps-10 pe-12 text-body text-text placeholder:text-text-muted"
        />
        {value ? (
          <button
            type="button"
            onClick={onClear}
            aria-label={t("dua.clearSearch")}
            className="absolute inset-y-0 end-1 my-auto grid size-11 place-items-center rounded-full text-text-muted hover:bg-surface-tint"
          >
            <X aria-hidden className="size-5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
