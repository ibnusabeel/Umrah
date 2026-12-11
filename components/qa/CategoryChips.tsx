"use client";

import { useI18n } from "@/components/system/I18nProvider";
import type { QaCategory } from "@/lib/schemas";
import type { QaCategoryId } from "@/lib/schema-primitives";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * C-14 FilterChip row for Q&A (T-030; DESIGN S-7).
 * Exactly four categories plus "ทั้งหมด". Labels come from the copy deck (the AR column is the
 * only source of Arabic category labels — `qa.json` carries TH/EN only), so an AR UI is never
 * left with Thai chips.
 */
export const QA_CATEGORY_LABEL: Record<QaCategoryId, TranslateKey> = {
  "cat-women": "qa.cat.women",
  "cat-crowd": "qa.cat.crowd",
  "cat-ihram": "qa.cat.ihram",
  "cat-compensation": "qa.cat.compensation",
};

export type CategoryFilter = QaCategoryId | "all";

export type CategoryChipsProps = {
  categories: readonly QaCategory[];
  value: CategoryFilter;
  onChange: (next: CategoryFilter) => void;
  className?: string;
};

export function CategoryChips({ categories, value, onChange, className }: CategoryChipsProps) {
  const { t } = useI18n();

  return (
    <div
      data-testid="qa-category-chips"
      role="group"
      aria-label={t("qa.title")}
      className={cn("-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1", className)}
    >
      <Chip selected={value === "all"} onClick={() => onChange("all")} label={t("qa.cat.all")} />
      {categories.map((category) => (
        <Chip
          key={category.id}
          selected={value === category.id}
          onClick={() => onChange(category.id)}
          label={t(QA_CATEGORY_LABEL[category.id])}
        />
      ))}
    </div>
  );
}

function Chip({ selected, onClick, label }: { selected: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-touch shrink-0 items-center rounded-full border px-3 text-label",
        selected ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface text-text",
      )}
    >
      {label}
    </button>
  );
}
