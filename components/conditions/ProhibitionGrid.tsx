"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { iconFor } from "@/components/system/icon-map";
import { pendingLangNameKey, pick, toContentLang } from "@/lib/content";
import type { Prohibition } from "@/lib/schemas";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * C-19 IconCard grid for Section B (T-034; SPEC US-8 AC 1/2/4; DESIGN S-14).
 *
 * Exactly the nine records passed in — never a hardcoded list, so the content-integrity gate is the
 * single source of truth. Single-open: opening a card closes the previous one. The expanded panel
 * carries the general-guidance framing, the "if this happened" line and the Q&A deep link that
 * pre-selects the prohibition's category (and question when data names one).
 */
export function ProhibitionGrid({ items }: { items: readonly Prohibition[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div data-testid="prohibition-grid" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <ProhibitionCard
          key={item.id}
          item={item}
          expanded={expandedId === item.id}
          onToggle={() => setExpandedId((current) => (current === item.id ? null : item.id))}
        />
      ))}
    </div>
  );
}

function ProhibitionCard({
  item,
  expanded,
  onToggle,
}: {
  item: Prohibition;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = pick(item, "title", contentLang);
  const teaser = pick(item, "teaser", contentLang);
  const general = pick(item, "general", contentLang);
  const ifBroken = pick(item, "ifBroken", contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const Icon = iconFor(item.icon);
  const panelId = `proh-panel-${item.id}`;
  const buttonId = `proh-button-${item.id}`;

  return (
    <article
      data-testid="prohibition-card"
      data-prohibition={item.id}
      className={cn(
        "overflow-hidden rounded-lg border bg-surface shadow-card card-lift",
        expanded ? "border-gold" : "border-line",
      )}
    >
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-touch w-full items-start gap-3 p-4 text-start transition-colors duration-fast hover:bg-surface-tint"
        >
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-sm bg-gold-soft">
            <Icon className="size-5 text-gold-ink" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-balance text-label font-strong text-text">{title.value}</span>
            <span className="mt-1 block text-bodysm text-text-soft">{teaser.value}</span>
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "mt-1 size-5 shrink-0 text-text-muted transition-transform duration-base",
              expanded && "rotate-180",
            )}
          />
        </button>
      </h3>

      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!expanded} className="border-t border-line/70 px-4 pb-4 pt-3">
        {expanded ? (
          <div data-testid="prohibition-detail" className="flex flex-col gap-2">
            <p className="text-caption font-strong uppercase tracking-label text-text-muted">{t("conditions.general")}</p>
            <p className="text-bodysm text-text">{general.value}</p>
            <p className="text-bodysm text-text-soft">{ifBroken.value}</p>
            <Link
              href={routes.qa({ cat: item.qaRef.categoryId, q: item.qaRef.questionId })}
              data-testid="prohibition-qa-link"
              className="inline-flex min-h-touch w-fit items-center gap-1 text-label text-primary underline underline-offset-2"
            >
              <span>{t("conditions.ifBroken")}</span>
              {lang === "ar" ? <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" /> : null}
            </Link>
            {pendingKey && (title.pending || teaser.pending || general.pending || ifBroken.pending) ? (
              <p className="text-caption text-text-muted">
                {t("sys.content.pending", { lang: t(pendingKey) })}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

