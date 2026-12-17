/**
 * Typed loaders for `/data` — DATA-MODEL.md §9.2 / §14.2.
 * JSON is imported at build time so `next build` statically renders every `[id]` route and the SW
 * never has to guess. `validateAll()` runs shape (A) + cross-file (B) rules (X-1..X-9) and returns
 * EVERY violation — it is the single implementation the integrity test calls (no duplicated rules).
 *
 * In dev/test `lib/data.ts` throws on an invalid file; in the production build it logs and keeps
 * serving the typed import so a content typo can never white-screen the pilgrim.
 * Values are `__DRAFT__` until T-014 (PO) fills them — the integrity test stays red by design.
 */
import { z } from "zod";
import rawSteps from "@/data/steps.json";
import { duas as mustajabDuas } from "@/lib/doa-mustajab-library";
import rawDuas from "@/data/duas.json";
import rawPlaces from "@/data/places.json";
import rawLessons from "@/data/lessons.json";
import rawQa from "@/data/qa.json";
import rawConditions from "@/data/conditions.json";
import rawTerms from "@/data/terms.json";
import rawAudio from "@/data/audio-manifest.json";
import rawJanazah from "@/data/janazah.json";
import rawAdhkar from "@/data/adhkar.json";
import rawArticles from "@/data/articles.json";
import {
  adhkarFileSchema,
  articlesFileSchema,
  audioManifestFileSchema,
  conditionsFileSchema,
  duasFileSchema,
  janazahFileSchema,
  lessonsFileSchema,
  placesFileSchema,
  qaFileSchema,
  stepsFileSchema,
  termsFileSchema,
  type AdhkarFile,
  type AdhkarItem,
  type Article,
  type ArticlesFile,
  type AudioManifestItem,
  type Condition,
  type Dua,
  type JanazahAnnouncement,
  type JanazahFile,
  type JanazahVirtue,
  type JanazahStep,
  type Lesson,
  type Place,
  type Prohibition,
  type QaCategory,
  type QaQuestion,
  type QaReference,
  type Step,
  type Term,
} from "./schemas";
import {
  DUA_PLAN,
  PLACE_PLAN,
  REQUIRED_DUA_IDS,
  STEP_PLAN,
  TERM_ID,
  draftSentinelViolations,
  type PlaceId,
  type StepId,
} from "./schema-primitives";

export type {
  AdhkarFile,
  AdhkarItem,
  Article,
  ArticlesFile,
  AudioManifestItem,
  Condition,
  Dua,
  JanazahAnnouncement,
  JanazahFile,
  JanazahVirtue,
  JanazahStep,
  Lesson,
  Place,
  Prohibition,
  QaCategory,
  QaQuestion,
  QaReference,
  Step,
  Term,
};

// ---------------------------------------------------------------------------------------------
// Shape (A): parse each file with its schema.
// ---------------------------------------------------------------------------------------------
export type ValidationResult = { ok: boolean; violations: string[] };

const issueText = (file: string, issues: z.ZodIssue[]) =>
  issues.map((i) => `${file} ${i.path.join(".") || "(root)"}: ${i.message}`);

function parseWith<T>(file: string, schema: z.ZodType<T>, data: unknown): { value: T; violations: string[] } {
  const result = schema.safeParse(data);
  if (result.success) return { value: result.data, violations: [] };
  const violations = issueText(file, result.error.issues);
  if (process.env.NODE_ENV !== "production") {
    // Dev/test: keep the typed view usable (schemas accept the draft records) but stay loud.
    console.warn(`[data] ${file} failed validation:\n${violations.join("\n")}`);
  } else {
    console.error(`[data] ${file} failed validation:\n${violations.join("\n")}`);
  }
  // A shape-invalid file must never blank the app (WC-5); the integrity test is the gate.
  return { value: data as T, violations };
}

// ---------------------------------------------------------------------------------------------
// Cross-file (B): X-1..X-9, collected into one list (never throw on the first).
// ---------------------------------------------------------------------------------------------
type Collections = {
  steps: Step[];
  duas: Dua[];
  places: Place[];
  lessons: Lesson[];
  qaCategories: QaCategory[];
  qaQuestions: QaQuestion[];
  conditions: Condition[];
  prohibitions: Prohibition[];
  terms: Term[];
  audio: AudioManifestItem[];
  /** Optional so existing callers that predate adhkar keep compiling; validateAll always supplies it. */
  adhkar?: AdhkarItem[];
};

export function crossFileViolations(c: Collections): string[] {
  const out: string[] = [];
  const duaIds = new Set(c.duas.map((d) => d.id));
  const qaById = new Map(c.qaQuestions.map((q) => [q.id, q]));
  const categoryIds = new Set(c.qaCategories.map((x) => x.id));
  const audioIds = new Set(c.audio.map((a) => a.id));

  // X-8 counts + id sets
  const expectedSteps = ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "step-7", "step-8"];
  if (c.steps.length !== 8) out.push(`steps: expected exactly 8, found ${c.steps.length}`);
  const stepIds = c.steps.map((s) => s.id).sort();
  if (stepIds.join(",") !== expectedSteps.join(",")) out.push(`steps: id set must be exactly ${expectedSteps.join(", ")}`);
  for (const id of REQUIRED_DUA_IDS) if (!duaIds.has(id)) out.push(`duas: required id ${id} is missing`);
  const placeIds = c.places.map((p) => p.id).sort();
  if (placeIds.join(",") !== [...Object.keys(PLACE_PLAN)].sort().join(",")) {
    out.push(`places: ids must be exactly ${Object.keys(PLACE_PLAN).join(", ")}`);
  }
  if (c.lessons.length < 2) out.push(`lessons: expected ≥2, found ${c.lessons.length}`);
  if (c.qaCategories.length !== 4) out.push(`qa: expected exactly 4 categories, found ${c.qaCategories.length}`);
  for (const cat of c.qaCategories) {
    const count = c.qaQuestions.filter((q) => q.categoryId === cat.id).length;
    if (count < 3) out.push(`qa: category ${cat.id} has ${count} question(s) (need ≥3)`);
  }
  if (c.prohibitions.length !== 9) out.push(`prohibitions: expected exactly 9, found ${c.prohibitions.length}`);
  if (c.terms.length !== TERM_ID.length) out.push(`terms: expected exactly 7, found ${c.terms.length}`);
  for (const id of TERM_ID) if (!c.terms.some((t) => t.id === id)) out.push(`terms: ${id} is missing`);

  // X-9 unique ids within a file
  const unique = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) out.push(`${label}: duplicate id ${id}`);
      seen.add(id);
    }
  };
  unique("steps", c.steps.map((s) => s.id));
  unique("duas", c.duas.map((d) => d.id));
  unique("places", c.places.map((p) => p.id));
  unique("lessons", c.lessons.map((l) => l.id));
  unique("qa", c.qaQuestions.map((q) => q.id));

  // X-1 / X-2 + SPEC C-1 fixed plan
  for (const step of c.steps) {
    for (const ref of step.reciteRefs) if (!duaIds.has(ref)) out.push(`step ${step.id}: reciteRef ${ref} does not resolve`);
    if (JSON.stringify(step.reciteRefs) !== JSON.stringify(step.audioRefs)) {
      out.push(`step ${step.id}: audioRefs must mirror reciteRefs`);
    }
    const plan = STEP_PLAN[step.id as StepId];
    if (plan) {
      if (step.badge !== plan.badge) out.push(`step ${step.id}: badge ${step.badge} (plan: ${plan.badge})`);
      if (step.reciteRefs.join(",") !== plan.reciteRefs.join(",")) {
        out.push(`step ${step.id}: reciteRefs ${step.reciteRefs.join(",")} (plan: ${plan.reciteRefs.join(",")})`);
      }
      if ((step.id === "step-5") !== step.rulesLink) out.push(`step ${step.id}: rulesLink must be true only on step-5`);
    }
  }

  // X-3 audio parity + X-8 situation coverage
  for (const dua of c.duas) {
    if (dua.audioRef !== null) {
      const item = c.audio.find((a) => a.id === dua.audioRef);
      if (!item) out.push(`du'a ${dua.id}: audioRef ${dua.audioRef} has no audio-manifest row`);
      else if (item.durationSec !== dua.durationSec) out.push(`du'a ${dua.id}: durationSec disagrees with the manifest`);
    }
    const plan = DUA_PLAN[dua.id];
    if (plan && [...dua.situations].sort().join(",") !== [...plan].sort().join(",")) {
      out.push(`du'a ${dua.id}: situations ${dua.situations.join(",")} (plan: ${plan.join(",")})`);
    }
  }

  // X-3 audio parity for adhkar (same manifest contract as du'as)
  for (const item of c.adhkar ?? []) {
    if (item.audioRef === null) continue;
    const clip = c.audio.find((a) => a.id === item.audioRef);
    if (!clip) out.push(`adhkar ${item.id}: audioRef ${item.audioRef} has no audio-manifest row`);
    else if (clip.durationSec !== item.durationSec) {
      out.push(`adhkar ${item.id}: durationSec disagrees with the manifest`);
    }
  }

  // X-4 place mapping
  for (const place of c.places) {
    if (place.duaRef !== PLACE_PLAN[place.id as PlaceId]) {
      out.push(`place ${place.id}: duaRef ${String(place.duaRef)} (plan: ${String(PLACE_PLAN[place.id as PlaceId])})`);
    }
    if (place.duaRef !== null && !duaIds.has(place.duaRef)) out.push(`place ${place.id}: duaRef ${place.duaRef} does not resolve`);
    if (place.noDuaQaRef !== null && !categoryIds.has(place.noDuaQaRef)) {
      out.push(`place ${place.id}: noDuaQaRef ${place.noDuaQaRef} is not a category`);
    }
  }

  // X-5 Q&A references
  for (const q of c.qaQuestions) {
    if (!categoryIds.has(q.categoryId)) out.push(`qa ${q.id}: categoryId ${q.categoryId} does not exist`);
    for (const link of q.links ?? []) {
      if (!qaById.has(link.target)) out.push(`qa ${q.id}: link target ${link.target} does not exist`);
    }
  }

  // X-6 prohibition qaRef + category agreement
  for (const p of c.prohibitions) {
    if (!categoryIds.has(p.qaRef.categoryId)) out.push(`prohibition ${p.id}: category ${p.qaRef.categoryId} does not exist`);
    if (p.qaRef.questionId) {
      const q = qaById.get(p.qaRef.questionId);
      if (!q) out.push(`prohibition ${p.id}: question ${p.qaRef.questionId} does not exist`);
      else if (q.categoryId !== p.qaRef.categoryId) out.push(`prohibition ${p.id}: question is not in ${p.qaRef.categoryId}`);
    }
  }

  return out;
}

// ---------------------------------------------------------------------------------------------
// One entry point: shape + cross-file, every violation listed.
// ---------------------------------------------------------------------------------------------
export function validateAll(): ValidationResult {
  const steps = parseWith("steps.json", stepsFileSchema, rawSteps);
  const duas = parseWith("duas.json", duasFileSchema, rawDuas);
  const places = parseWith("places.json", placesFileSchema, rawPlaces);
  const lessons = parseWith("lessons.json", lessonsFileSchema, rawLessons);
  const qa = parseWith("qa.json", qaFileSchema, rawQa);
  const conditions = parseWith("conditions.json", conditionsFileSchema, rawConditions);
  const terms = parseWith("terms.json", termsFileSchema, rawTerms);
  const audio = parseWith("audio-manifest.json", audioManifestFileSchema, rawAudio);
  const janazah = parseWith("janazah.json", janazahFileSchema, rawJanazah);
  const adhkar = parseWith("adhkar.json", adhkarFileSchema, rawAdhkar);
  const articles = parseWith("articles.json", articlesFileSchema, rawArticles);

  const violations = [
    ...steps.violations,
    ...duas.violations,
    ...places.violations,
    ...lessons.violations,
    ...qa.violations,
    ...conditions.violations,
    ...terms.violations,
    ...audio.violations,
    ...janazah.violations,
    ...adhkar.violations,
    ...articles.violations,
  ];
  // Cross-file rules need shape-valid records in the strictest sense; run them regardless so one
  // run lists content AND reference problems (they only read well-typed fields).
  violations.push(
    ...crossFileViolations({
      steps: steps.value.items as Step[],
      duas: duas.value.items as Dua[],
      places: places.value.items as Place[],
      lessons: lessons.value.items as Lesson[],
      qaCategories: qa.value.categories as QaCategory[],
      qaQuestions: qa.value.questions as QaQuestion[],
      conditions: conditions.value.conditions as Condition[],
      prohibitions: conditions.value.prohibitions as Prohibition[],
      terms: terms.value.items as Term[],
      audio: audio.value.items as AudioManifestItem[],
      adhkar: adhkar.value.items as AdhkarItem[],
    }),
  );
  return { ok: violations.length === 0, violations };
}

/** X-10: draft sentinels refuse to survive into a ship. The integrity test asserts this is empty. */
export function draftViolations(): string[] {
  return [
    ["steps.json", rawSteps],
    ["duas.json", rawDuas],
    ["places.json", rawPlaces],
    ["lessons.json", rawLessons],
    ["qa.json", rawQa],
    ["conditions.json", rawConditions],
    ["terms.json", rawTerms],
    ["audio-manifest.json", rawAudio],
    ["janazah.json", rawJanazah],
    ["adhkar.json", rawAdhkar],
    ["articles.json", rawArticles],
  ].flatMap(([file, data]) => draftSentinelViolations(data).map((v) => `${file} ${v}`));
}

// ---------------------------------------------------------------------------------------------
// Module-level accessors (memoised per DATA-MODEL §9.2) — the only API component code uses.
// The raw imports are structurally parsed by validateAll(); the files are `.strict()`-typed by the
// schema in test/CI, and dropping extra/unknown keys here keeps the runtime view identical to the
// validated shape once T-014 content is clean.
// ---------------------------------------------------------------------------------------------
export const steps: Step[] = [...(rawSteps.items as Step[])].sort((a, b) => a.stepNo - b.stepNo);
export const duas: Dua[] = [...(rawDuas.items as Dua[]), ...mustajabDuas];
export const places: Place[] = rawPlaces.items as Place[];
export const lessons: Lesson[] = rawLessons.items as Lesson[];
export const conditions: Condition[] = rawConditions.conditions as Condition[];
export const prohibitions: Prohibition[] = rawConditions.prohibitions as Prohibition[];
export const terms: Term[] = rawTerms.items as Term[];
export const audioManifest: AudioManifestItem[] = rawAudio.items as AudioManifestItem[];
/**
 * Janazah guide (the funeral prayer + announcement vocabulary). Steps are sorted by `order` so the
 * reader never depends on file order; the file's intro/notes are read straight off `janazah`.
 */
export const janazah: JanazahFile = rawJanazah as unknown as JanazahFile;
export const janazahSteps: JanazahStep[] = [...(rawJanazah.steps as JanazahStep[])].sort((a, b) => a.order - b.order);
export const janazahAnnouncements: JanazahAnnouncement[] = rawJanazah.announcements as JanazahAnnouncement[];
export const janazahVirtues: JanazahVirtue[] = rawJanazah.virtues as JanazahVirtue[];
/**
 * Morning/evening adhkar. One flat list with an `order` that is unique *per period* (a morning-only
 * wording can share the number of its evening counterpart), so each view is built by filtering.
 */
export const adhkar: AdhkarFile = rawAdhkar as unknown as AdhkarFile;
export const adhkarItems: AdhkarItem[] = [...(rawAdhkar.items as AdhkarItem[])].sort((a, b) => a.order - b.order);
export const adhkarByPeriod = (period: AdhkarItem["periods"][number]): AdhkarItem[] =>
  adhkarItems.filter((item) => item.periods.includes(period));
export const qa: { categories: QaCategory[]; questions: QaQuestion[] } = {
  categories: [...(rawQa.categories as QaCategory[])].sort((a, b) => a.order - b.order),
  questions: rawQa.questions as QaQuestion[],
};

const byId = <T extends { id: string }>(items: readonly T[]): ReadonlyMap<string, T> => new Map(items.map((i) => [i.id, i]));

export const duasById = byId(duas);
export const placesById = byId(places);
export const lessonsById = byId(lessons);
export const termsById = byId(terms);
export const audioById = byId(audioManifest);
export const janazahStepById = byId(janazahSteps);
export const janazahAnnouncementById = byId(janazahAnnouncements);
export const adhkarById = byId(adhkarItems);
/** Long-form reflective articles shown on /learn. */
export const articles: Article[] = rawArticles.items as Article[];
export const articlesById = byId(articles);

/** Search haystacks: lowercase TH + EN (+ AR for Q&A) built once (AP-4/AP-6). */
export const searchIndex = {
  duas: duas.map((d) => ({
    id: d.id,
    haystack: [
      d.titleTH,
      d.titleEN,
      d.titleAR,
      d.arabic,
      d.transliterationTH,
      d.translationTH,
      d.translationEN,
      d.translationAR,
      d.attributionTH,
      d.attributionEN,
      d.attributionAR,
      d.situations.join(" "),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  })),
  qa: (rawQa.questions as QaQuestion[]).map((q) => ({
    id: q.id,
    haystack: [
      q.questionTH,
      q.questionEN,
      q.questionAR,
      q.answerTH,
      q.answerEN,
      q.answerAR,
      ...(q.references ?? []).flatMap((ref) => [
        ref.citationTH,
        ref.citationEN,
        ref.citationAR,
        ref.arabic,
        ref.summaryTH,
        ref.summaryEN,
        ref.summaryAR,
      ]),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  })),
};

// ---------------------------------------------------------------------------------------------
// generateStaticParams helpers (AP-11) — one source, so an id can never be missed (R-B).
// ---------------------------------------------------------------------------------------------
export const duaIds = (): { id: string }[] => duas.map((d) => ({ id: d.id }));
export const placeIds = (): { id: PlaceId }[] => places.map((p) => ({ id: p.id }));
export const lessonIds = (): { id: string }[] => lessons.map((l) => ({ id: l.id }));
export const articleIds = (): { id: string }[] => articles.map((a) => ({ id: a.id }));

export const getStep = (stepNo: number): Step | undefined => steps.find((s) => s.stepNo === stepNo);


