"use client";

import { useMemo } from "react";
import { useI18n } from "@/components/system/I18nProvider";
import { toContentLang } from "@/lib/content";
import { findTerms } from "@/lib/terms-map";
import { TermTooltip } from "@/components/terms/TermTooltip";

/**
 * Renders a string with every terminology-map term wrapped in C-25 (T-044).
 *
 * When the string has no term it returns the bare string, so existing copy and exact-text
 * assertions are untouched. When it does, only the term substring becomes interactive — the rest
 * of the sentence stays a plain text node.
 *
 * Do NOT place this inside an anchor/button: C-25's trigger is a button and nested interactive
 * elements are invalid (axe `nested-interactive`). Callers pass headings, paragraphs and other
 * non-interactive containers.
 *
 * `as="heading"` (B-031): a heading's accessible name must stay the plain sentence. A button inside
 * the heading contributes only the term text to the name, so the heading reads as the last word of
 * the sentence (e.g. "ตัลบิยะห์" instead of "ขั้นที่ 3 ตัลบิยะห์"). In heading mode the sentence is
 * rendered as text and each term is followed by a separate, small C-25 trigger — the heading's own
 * text is never wrapped.
 */
export function TermText({
  text,
  className,
  as = "prose",
}: {
  text: string;
  className?: string;
  /** `prose` = inline term buttons inside the sentence; `heading` = sentence + trailing triggers. */
  as?: "prose" | "heading";
}) {
  const { lang } = useI18n();
  const contentLang = toContentLang(lang);
  const matches = useMemo(() => findTerms(text, contentLang), [text, contentLang]);

  if (matches.length === 0) return <>{text}</>;

  if (as === "heading") {
    // The sentence stays one plain text node (so the heading's accessible name is intact). The
    // trigger is an icon-only button appended after it; only the *first* occurrence is offered,
    // because a heading usually names one term and repeating the icon reads as noise.
    const first = matches[0];
    return (
      <span className={className}>
        {text}
        <TermTooltip termId={first.termId} displayText="" variant="icon" />
      </span>
    );
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  matches.forEach((match, index) => {
    if (match.start > cursor) parts.push(text.slice(cursor, match.start));
    parts.push(
      <TermTooltip
        key={`${match.termId}-${match.start}-${index}`}
        termId={match.termId}
        displayText={match.text}
      />,
    );
    cursor = match.end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));

  return <span className={className}>{parts}</span>;
}
