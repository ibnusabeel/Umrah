"use client";

import { BookOpen, ChevronDown, ChevronRight } from "lucide-react";
import { useI18n } from "@/components/system/I18nProvider";
import { ArabicText } from "@/components/dua/ArabicText";
import { highlightSegments } from "@/lib/search";
import {
  pendingLangNameKey,
  qaReferenceCitation,
  qaReferenceSummary,
  questionAnswer,
  questionPrompt,
  toContentLang,
} from "@/lib/content";
import type { QaQuestion, QaRefKind } from "@/lib/schemas";
import type { TranslateKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * C-18 AccordionItem list for Q&A (T-030; DESIGN S-7 / C-18).
 *
 * - Single-open is enforced by the parent's `expandedId` (opening another closes the first).
 * - The header is a real button with `aria-expanded` + `aria-controls`; Enter/Space work natively.
 * - Search matches in question and answer are marked; answer-only hits carry `qa.foundInAnswer`.
 * - A long answer scrolls inside its own panel (`max-h-[60vh]`) so the next question stays reachable.
 * - `qa.goCompensation` links are in-place actions: they switch the category chip and open the
 *   target question, so they are buttons, not navigation.
 */
export type QuestionAccordionProps = {
  questions: readonly QaQuestion[];
  expandedId: string | null;
  onToggle: (id: string) => void;
  query: string;
  answerOnlyIds: ReadonlySet<string>;
  onFollowLink: (targetId: string) => void;
  className?: string;
};

const REF_KIND_LABEL: Record<QaRefKind, TranslateKey> = {
  quran: "qa.ref.quran",
  hadith: "qa.ref.hadith",
  fatwa: "qa.ref.fatwa",
  fiqh: "qa.ref.fiqh",
};

const REF_KIND_TONE: Record<QaRefKind, string> = {
  quran: "bg-gold-soft text-gold-ink",
  hadith: "bg-primary-soft text-primary-ink",
  fatwa: "bg-sky-soft text-sky-ink",
  fiqh: "bg-blush-soft text-blush-ink",
};

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightSegments(text, query).map((segment, index) =>
        segment.match ? (
          <mark key={index} className="rounded-xs bg-highlight px-0.5 text-text">
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

export function QuestionAccordion({
  questions,
  expandedId,
  onToggle,
  query,
  answerOnlyIds,
  onFollowLink,
  className,
}: QuestionAccordionProps) {
  const { t, lang } = useI18n();
  const contentLang = toContentLang(lang);
  const pendingKey = pendingLangNameKey(contentLang);

  return (
    <div data-testid="qa-accordion" className={cn("flex flex-col gap-3", className)}>
      {questions.map((question) => {
        const expanded = expandedId === question.id;
        const prompt = questionPrompt(question, contentLang);
        const answer = questionAnswer(question, contentLang);
        const pending = prompt.pending || answer.pending;
        const panelId = `qa-panel-${question.id}`;
        const buttonId = `qa-button-${question.id}`;

        return (
          <article
            key={question.id}
            data-testid="qa-item"
            data-question={question.id}
            className="overflow-hidden rounded-lg border border-line bg-surface shadow-card"
          >
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => onToggle(question.id)}
                className="flex min-h-touch w-full items-start gap-2 rounded-lg p-4 text-start"
              >
                <span className="min-w-0 flex-1 text-label font-strong text-text">
                  <Marked text={prompt.value} query={query} />
                </span>
                {answerOnlyIds.has(question.id) ? (
                  <span
                    data-testid="qa-found-in-answer"
                    className="shrink-0 rounded-full bg-sky-soft px-2 py-0.5 text-caption text-sky-ink"
                  >
                    {t("qa.foundInAnswer")}
                  </span>
                ) : null}
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "mt-0.5 size-5 shrink-0 text-text-muted transition-transform duration-base",
                    expanded && "rotate-180",
                  )}
                />
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!expanded}
              className="px-4 pb-4"
            >
              {expanded ? (
                <>
                  <div
                    data-testid="qa-answer"
                    className="max-h-[60vh] overflow-y-auto pe-1 text-body text-text"
                  >
                    {answer.value.split(/\n{2,}/).map((paragraph, index) => (
                      <p key={index} className={cn("whitespace-pre-line", index > 0 && "mt-3")}>
                        <Marked text={paragraph} query={query} />
                      </p>
                    ))}

                    {question.references.length > 0 ? (
                      <section
                        data-testid="qa-references"
                        aria-label={t("qa.references.heading")}
                        className="mt-4 border-t border-line pt-3"
                      >
                        <div className="flex items-center gap-1.5 text-caption font-strong uppercase tracking-label text-text-muted">
                          <BookOpen aria-hidden className="size-3.5 shrink-0 text-primary" />
                          <span>{t("qa.references.heading")}</span>
                          <span className="ms-auto font-normal normal-case tracking-normal text-text-muted">
                            {t("qa.references.count", { n: question.references.length })}
                          </span>
                        </div>
                        <ul className="mt-2.5 flex flex-col gap-2.5">
                          {question.references.map((ref, index) => {
                            const citation = qaReferenceCitation(ref, contentLang);
                            const summary = qaReferenceSummary(ref, contentLang);
                            return (
                              <li
                                key={`${question.id}-ref-${index}`}
                                data-testid="qa-reference-item"
                                data-ref-kind={ref.kind}
                                className="rounded-md border border-line bg-surface-tint p-3"
                              >
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span
                                    className={cn(
                                      "shrink-0 rounded-full px-2 py-0.5 text-caption font-strong",
                                      REF_KIND_TONE[ref.kind],
                                    )}
                                  >
                                    {t(REF_KIND_LABEL[ref.kind])}
                                  </span>
                                  <span className="text-caption font-strong text-text">
                                    <Marked text={citation.value} query={query} />
                                  </span>
                                </div>
                                {ref.arabic ? (
                                  <div className="mt-2 rounded-sm border border-line bg-surface px-3 py-2">
                                    <ArabicText size="card">{ref.arabic}</ArabicText>
                                  </div>
                                ) : null}
                                <p className="mt-2 border-s-2 border-gold ps-3 text-bodysm leading-relaxed text-text-soft">
                                  <Marked text={summary.value} query={query} />
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    ) : null}
                  </div>
                  {pending && pendingKey ? (
                    <p className="mt-2 text-caption text-text-muted">
                      {t("sys.content.pending", { lang: t(pendingKey) })}
                    </p>
                  ) : null}
                  {question.links?.map((link) => (
                    <button
                      key={`${question.id}-${link.target}`}
                      type="button"
                      data-testid="qa-compensation-link"
                      onClick={() => onFollowLink(link.target)}
                      className="mt-2 inline-flex min-h-touch items-center gap-1 text-label text-primary underline underline-offset-2"
                    >
                      <span>{t(link.key)}</span>
                      {lang === "ar" ? <ChevronRight aria-hidden className="size-4 rtl:-scale-x-100" /> : null}
                    </button>
                  ))}
                </>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

