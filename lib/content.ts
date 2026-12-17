/**
 * Content access — DATA-MODEL.md §2.2 / §3.3, DESIGN §Content vs chrome split.
 *
 * `pick(rec, "title", "AR")` reads `rec.titleAR ?? rec.titleTH`; when it falls back to Thai for a
 * non-TH language it reports `pending: true`, and the component renders `sys.content.pending`
 * (never a blank field, never a raw key).
 *
 * The field argument is typed per collection (`FieldOf<K>`): `pick(place, "title", "AR")` does not
 * compile — only `pick(place, "name", "AR")` does (debate-5 C-1).
 */
import type { AdhkarItem, Condition, Dua, JanazahAnnouncement, JanazahVirtue, JanazahStep, Lesson, Place, Prohibition, QaCategory, QaQuestion, QaReference, QuizOption, QuizQuestion, Step, Term } from "./schemas";
import type { ContentLang } from "./schema-primitives";

export type { ContentLang };

export type Picked = { value: string; pending: boolean };
export type PickedList = { value: string[]; pending: boolean };

type FieldMap = {
  step: "title" | "summary" | "cautionNote";
  dua: "title" | "translation";
  place: "name" | "teaser" | "doHere" | "guidance";
  lesson: "title" | "summary" | "body" | "reflection";
  quizQuestion: "question";
  quizOption: "text" | "explanation";
  qaCategory: "label";
  qaQuestion: "question" | "answer";
  qaReference: "citation" | "summary";
  condition: "title" | "text";
  prohibition: "title" | "teaser" | "general" | "ifBroken";
  term: "term" | "definition";
  janazahStep: "title" | "body" | "note";
  janazahAnnouncement: "literal" | "usage";
  janazahVirtue: "title" | "body";
  adhkar: "title" | "translation";
};

export type RecordKind = keyof FieldMap;
export type FieldOf<K extends RecordKind> = FieldMap[K];

/** Record-kind → record type. */
export type RecordKindRecord = {
  step: Step;
  dua: Dua;
  place: Place;
  lesson: Lesson;
  quizQuestion: QuizQuestion;
  quizOption: QuizOption;
  qaCategory: QaCategory;
  qaQuestion: QaQuestion;
  qaReference: QaReference;
  condition: Condition;
  prohibition: Prohibition;
  term: Term;
  janazahStep: JanazahStep;
  janazahAnnouncement: JanazahAnnouncement;
  janazahVirtue: JanazahVirtue;
  adhkar: AdhkarItem;
};

/** Fields whose value is an array of sentences (picked wholesale, never mixed element-by-element). */
const LIST_FIELDS: ReadonlySet<string> = new Set(["doHere", "body", "reflection"]);

const readString = (rec: Record<string, unknown>, key: string): string | undefined => {
  const value = rec[key];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
};

const readList = (rec: Record<string, unknown>, key: string): string[] | undefined => {
  const value = rec[key];
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const strings = value.filter((v): v is string => typeof v === "string" && v.trim() !== "");
  return strings.length === value.length ? strings : undefined;
};

export function pick<K extends RecordKind>(rec: RecordKindRecord[K], field: FieldOf<K>, lang: ContentLang): Picked {
  const record = rec as unknown as Record<string, unknown>;
  const th = readString(record, `${field}TH`);
  if (lang === "TH" || LIST_FIELDS.has(field)) return { value: th ?? "", pending: false };
  const localized = readString(record, `${field}${lang}`);
  return localized ? { value: localized, pending: false } : { value: th ?? "", pending: true };
}

export function pickList<K extends RecordKind>(rec: RecordKindRecord[K], field: FieldOf<K>, lang: ContentLang): PickedList {
  const record = rec as unknown as Record<string, unknown>;
  const th = readList(record, `${field}TH`);
  if (lang === "TH") return { value: th ?? [], pending: false };
  const localized = readList(record, `${field}${lang}`);
  return localized ? { value: localized, pending: false } : { value: th ?? [], pending: true };
}

// Convenience wrappers so call sites read naturally and stay type-checked per collection.
export const stepTitle = (s: Step, lang: ContentLang) => pick(s, "title", lang);
export const stepSummary = (s: Step, lang: ContentLang) => pick(s, "summary", lang);
export const stepCaution = (s: Step, lang: ContentLang) => pick(s, "cautionNote", lang);
export const duaTitle = (d: Dua, lang: ContentLang) => pick(d, "title", lang);
export const duaTranslation = (d: Dua, lang: ContentLang) => pick(d, "translation", lang);
export const placeName = (p: Place, lang: ContentLang) => pick(p, "name", lang);
export const placeTeaser = (p: Place, lang: ContentLang) => pick(p, "teaser", lang);
export const placeDoHere = (p: Place, lang: ContentLang) => pickList(p, "doHere", lang);
export const placeGuidance = (p: Place, lang: ContentLang) => pick(p, "guidance", lang);
export const lessonTitle = (l: Lesson, lang: ContentLang) => pick(l, "title", lang);
export const lessonSummary = (l: Lesson, lang: ContentLang) => pick(l, "summary", lang);
export const lessonBody = (l: Lesson, lang: ContentLang) => pickList(l, "body", lang);
/** Optional inner, contemplative layer of a lesson (S-9 "moment of stillness"); `[]` when absent. */
export const lessonReflection = (l: Lesson, lang: ContentLang): PickedList => pickList(l, "reflection", lang);
export const questionPrompt = (q: QaQuestion, lang: ContentLang) => pick(q, "question", lang);
export const questionAnswer = (q: QaQuestion, lang: ContentLang) => pick(q, "answer", lang);
export const qaReferenceCitation = (r: QaReference, lang: ContentLang) => pick(r, "citation", lang);
export const qaReferenceSummary = (r: QaReference, lang: ContentLang) => pick(r, "summary", lang);
export const termText = (t: Term, lang: ContentLang) => pick(t, "term", lang);
export const termDefinition = (t: Term, lang: ContentLang) => pick(t, "definition", lang);

// Janazah guide — steps, announcement vocabulary, footnotes.
export const janazahStepTitle = (s: JanazahStep, lang: ContentLang) => pick(s, "title", lang);
export const janazahStepBody = (s: JanazahStep, lang: ContentLang) => pickList(s, "body", lang);
export const janazahStepNote = (s: JanazahStep, lang: ContentLang) => pick(s, "note", lang);
export const announcementLiteral = (a: JanazahAnnouncement, lang: ContentLang) => pick(a, "literal", lang);
export const announcementUsage = (a: JanazahAnnouncement, lang: ContentLang) => pick(a, "usage", lang);
export const janazahVirtueTitle = (v: JanazahVirtue, lang: ContentLang) => pick(v, "title", lang);
export const janazahVirtueBody = (v: JanazahVirtue, lang: ContentLang) => pick(v, "body", lang);

// Adhkar — title and meaning localise; the Thai transliteration is invariant (it is the reading aid).
export const adhkarTitle = (a: AdhkarItem, lang: ContentLang) => pick(a, "title", lang);
export const adhkarTranslation = (a: AdhkarItem, lang: ContentLang) => pick(a, "translation", lang);
/** Invariant Thai phonetic reading of the Arabic — never localised, never swapped for a translation. */
export const adhkarTransliteration = (a: AdhkarItem): string => a.transliterationTH;

/**
 * Invariant Thai phonetic reading of a du'a's Arabic — a pronunciation aid only, never localised and
 * never swapped for the translation. Empty string when the record has no reading.
 */
export const duaTransliteration = (d: Dua): string => d.transliterationTH ?? "";

/**
 * Optional origin / speaker attribution shown beneath the du'a (e.g. "ดุอาอ์ของนบีอิบรอฮีม").
 * Falls back silently to Thai when EN/AR is unset so an optional caption never triggers a extra pending notice.
 */
export const duaAttribution = (d: Dua, lang: ContentLang): string => {
  if (lang === "EN") return d.attributionEN ?? d.attributionTH ?? "";
  if (lang === "AR") return d.attributionAR ?? d.attributionTH ?? "";
  return d.attributionTH ?? "";
};

/** UI language (`th|en|ar`) → content language (`TH|EN|AR`). */
export const toContentLang = (lang: "th" | "en" | "ar"): ContentLang => lang.toUpperCase() as ContentLang;

/** `sys.content.pending` names the missing language via a chrome key. */
export const pendingLangNameKey = (lang: ContentLang): "lang.en" | "lang.ar" | null => {
  if (lang === "EN") return "lang.en";
  if (lang === "AR") return "lang.ar";
  return null;
};

/** The Arabic recitation is invariant across UI languages (DESIGN principle 4). */
export const RECITATION_LANG: ContentLang = "AR";
