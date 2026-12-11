"use client";

import { Search, X } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";

export type DuaSearchProps = { value: string; onChange: (value: string) => void; onClear: () => void };

export function DuaSearch({ value, onChange, onClear }: DuaSearchProps) {
  const { t } = useI18n();
  const id = "dua-search";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-caption font-strong uppercase tracking-label text-text-muted">
        {t("dua.search.label")}
      </label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute inset-y-0 start-4 my-auto size-5 text-text-muted" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("dua.search.placeholder")}
          data-testid="dua-search"
          className="min-h-primary w-full rounded-full border border-line bg-surface ps-12 pe-14 text-body text-text shadow-card transition-colors duration-fast placeholder:text-text-muted focus-visible:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
        {value ? (
          <button
            type="button"
            onClick={onClear}
            aria-label={t("dua.clearSearch")}
            className="absolute inset-y-0 end-1.5 my-auto grid size-11 place-items-center rounded-full text-text-muted transition-colors duration-fast hover:bg-surface-tint hover:text-text"
          >
            <X aria-hidden className="size-5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
