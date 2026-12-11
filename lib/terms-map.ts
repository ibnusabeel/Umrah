/**
 * Terminology map (T-044; DESIGN §Terminology map; SPEC US-10 AC 1/4).
 *
 * Finds the 7 required religious terms in a rendered string and returns non-overlapping spans.
 * Terms are content (`data/terms.json`); this module only locates them. Matching rules:
 *   - the current UI language's term name (TH / EN, AR via the standard Arabic forms below);
 *   - `aliases` from the data (misspelled/variant forms, US-10 AC 4);
 *   - Latin terms match on word boundaries, case-insensitively ("sai" never matches "said");
 *   - Thai/Arabic terms match as substrings (those scripts have no word separators).
 *
 * The Arabic forms are the names of the same seven terms already translated in the chrome deck
 * (`lib/i18n/ar.ts`); the definitions themselves fall back to Thai with `sys.content.pending`
 * because `definitionAR` is not authored yet (C-3.6, never a blank field).
 */
import { terms } from "@/lib/data";
import type { ContentLang, TermId } from "@/lib/schema-primitives";

export type TermMatch = {
  termId: TermId;
  /** Index into the source string. */
  start: number;
  end: number;
  /** The exact substring that matched (used as the visible term text). */
  text: string;
};

const ARABIC_FORMS: Record<TermId, readonly string[]> = {
  "term-tawaf": ["الطواف", "طواف"],
  "term-sai": ["السعي", "سعي"],
  "term-ihram": ["الإحرام", "إحرام"],
  "term-talbiyah": ["التلبية", "تلبية"],
  "term-yamani": ["الركن اليماني", "اليماني"],
  "term-rukn": ["الركن", "ركن"],
  "term-fidyah": ["الفدية", "فدية"],
};

const isLatin = (value: string): boolean => /[A-Za-z]/.test(value);

function needlesFor(term: (typeof terms)[number], lang: ContentLang): string[] {
  const list: string[] = [];
  if (lang === "TH") list.push(term.termTH);
  else if (lang === "EN") list.push(term.termEN ?? term.termTH);
  else {
    list.push(...ARABIC_FORMS[term.id as TermId]);
    list.push(term.termAR ?? term.termEN ?? term.termTH);
  }
  list.push(term.termTH);
  for (const alias of term.aliases ?? []) list.push(alias);
  return [...new Set(list.filter((needle) => needle.trim().length > 0))];
}

/** All non-overlapping term occurrences, ordered by position. */
export function findTerms(text: string, lang: ContentLang): TermMatch[] {
  if (!text) return [];
  const matches: TermMatch[] = [];
  const lower = text.toLowerCase();

  for (const term of terms) {
    for (const needle of needlesFor(term, lang)) {
      const needleLower = needle.toLowerCase();
      let from = 0;
      for (;;) {
        const index = lower.indexOf(needleLower, from);
        if (index === -1) break;
        from = index + 1;
        if (isLatin(needle)) {
          const before = text[index - 1];
          const after = text[index + needle.length];
          if (before && /[A-Za-z]/.test(before)) continue;
          if (after && /[A-Za-z]/.test(after)) continue;
        }
        matches.push({
          termId: term.id as TermId,
          start: index,
          end: index + needle.length,
          text: text.slice(index, index + needle.length),
        });
      }
    }
  }

  // Earliest first; at the same start prefer the longest needle (e.g. "Yemeni corner" over "Yemeni").
  matches.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const result: TermMatch[] = [];
  let lastEnd = 0;
  for (const match of matches) {
    if (match.start < lastEnd) continue;
    result.push(match);
    lastEnd = match.end;
  }
  return result;
}
