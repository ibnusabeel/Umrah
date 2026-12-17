/**
 * Du'a search (T-023; US-4 AC 4 / edge cases; DESIGN S-6).
 *
 * Requirements are deliberately narrow: trim, case-insensitive substring over Thai + English
 * (plus Arabic title/translation as a harmless extra), 150 ms debounce in the component, and a
 * `<mark>` for the matching substring. No diacritic folding and no Arabic morphology (out of scope).
 */
import { qa, searchIndex } from "./data";
import type { Dua, QaQuestion } from "./schemas";
import { SITUATION, type ContentLang, type Situation } from "./schema-primitives";

export const normalizeQuery = (query: string): string => query.trim().toLowerCase();

/** Ids whose haystack contains the trimmed, lowercased query. Empty query → all ids. */
export function searchDuaIds(query: string): string[] {
  const needle = normalizeQuery(query);
  if (!needle) return searchIndex.duas.map((entry) => entry.id);
  return searchIndex.duas.filter((entry) => entry.haystack.includes(needle)).map((entry) => entry.id);
}

export type HighlightSegment = { text: string; match: boolean };

/** Split `text` into alternating plain/marked segments for the first `query` occurrences. */
export function highlightSegments(text: string, query: string): HighlightSegment[] {
  const needle = normalizeQuery(query);
  if (!needle || !text) return [{ text, match: false }];

  const haystack = text.toLowerCase();
  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (;;) {
    const index = haystack.indexOf(needle, cursor);
    if (index === -1) break;
    if (index > cursor) segments.push({ text: text.slice(cursor, index), match: false });
    segments.push({ text: text.slice(index, index + needle.length), match: true });
    cursor = index + needle.length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments.length > 0 ? segments : [{ text, match: false }];
}

export const situationCounts = (duas: readonly Dua[]): Record<Situation, number> => {
  const counts = Object.fromEntries(SITUATION.map((situation) => [situation, 0])) as Record<Situation, number>;
  for (const dua of duas) {
    for (const situation of dua.situations) counts[situation] += 1;
  }
  return counts;
};

// ---------------------------------------------------------------------------------------------
// Q&A search (T-030; US-5 AC 3 / edge cases; DESIGN S-7).
// Search spans question AND answer text. An answer-only hit is tagged `qa.foundInAnswer`, so the
// screen never implies the words were in the question. All three content languages are searched
// because TH/EN/AR records may fall back to Thai (content-fallback rule G-3).
// ---------------------------------------------------------------------------------------------
export type QaSearchHit = { id: string; foundInAnswer: boolean };

const localizedHaystack = (th: string, en: string | undefined, ar: string | undefined, lang: ContentLang): string => {
  const localized = lang === "EN" ? en : lang === "AR" ? ar : undefined;
  return [th, localized].filter(Boolean).join(" ").toLowerCase();
};

const qaQuestionHaystack = (q: QaQuestion, lang: ContentLang): string =>
  localizedHaystack(q.questionTH, q.questionEN, q.questionAR, lang);

const qaAnswerHaystack = (q: QaQuestion, lang: ContentLang): string => {
  const answer = localizedHaystack(q.answerTH, q.answerEN, q.answerAR, lang);
  const refs = (q.references ?? [])
    .map((ref) =>
      [
        localizedHaystack(ref.citationTH, ref.citationEN, ref.citationAR, lang),
        localizedHaystack(ref.summaryTH, ref.summaryEN, ref.summaryAR, lang),
        ref.arabic?.toLowerCase(),
      ]
        .filter(Boolean)
        .join(" "),
    )
    .join(" ");
  return refs ? `${answer} ${refs}` : answer;
};

/**
 * Empty query → every question, none tagged. Otherwise one hit per matching question.
 * The haystack is the displayed content language plus its Thai fallback, so a hit is always
 * visible in the rendered question/answer (never a match in a language the screen is not showing).
 */
export function searchQaHits(query: string, lang: ContentLang = "TH"): QaSearchHit[] {
  const needle = normalizeQuery(query);
  if (!needle) return qa.questions.map((question) => ({ id: question.id, foundInAnswer: false }));
  const hits: QaSearchHit[] = [];
  for (const question of qa.questions) {
    const inQuestion = qaQuestionHaystack(question, lang).includes(needle);
    const inAnswer = qaAnswerHaystack(question, lang).includes(needle);
    if (inQuestion || inAnswer) hits.push({ id: question.id, foundInAnswer: !inQuestion && inAnswer });
  }
  return hits;
}
