"use client";

import { useI18n } from "@/components/system/I18nProvider";
import { iconFor } from "@/components/system/icon-map";
import { pendingLangNameKey, pick, toContentLang } from "@/lib/content";
import type { Condition } from "@/lib/schemas";
import { TermText } from "@/components/terms/TermText";

/**
 * Section A condition card (T-034; SPEC US-8 AC 1; DESIGN S-14).
 * Icon in a pastel circle, short title, one-line explanation. Icons are decorative; the title is
 * the accessible content. A long title wraps (`break-words`) rather than truncating.
 */
export function ConditionCard({ condition }: { condition: Condition }) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const title = pick(condition, "title", contentLang);
  const text = pick(condition, "text", contentLang);
  const pendingKey = pendingLangNameKey(contentLang);
  const Icon = iconFor(condition.icon);

  return (
    <article
      data-testid="condition-card"
      data-condition={condition.id}
      className="rounded-lg border border-line bg-surface p-4 shadow-card card-lift"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-sm border border-primary/15 bg-primary-soft">
          <Icon className="size-5 text-primary-ink" />
        </span>
        <div className="min-w-0">
          <h3 className="break-words text-balance text-label font-strong text-text">
            <TermText text={title.value} as="heading" />
          </h3>
          <p className="mt-1 text-bodysm text-text-soft">
            <TermText text={text.value} />
          </p>
          {pendingKey && (title.pending || text.pending) ? (
            <p className="mt-1 text-caption text-text-muted">
              {t("sys.content.pending", { lang: t(pendingKey) })}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

