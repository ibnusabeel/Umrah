/**
 * Zod schemas for the eight `/data` files — implements DATA-MODEL.md §3 EXACTLY.
 * Every object is `.strict()`; per-language keys are flat+suffixed (§2.2). Cross-file rules live in
 * `lib/data.ts` `validateAll()` (§5). No values are enforced here that T-013 might legitimately
 * change except through the STEP_PLAN / DUA_PLAN / PLACE_PLAN constants (DATA-MODEL §3.1 note).
 */
import { z } from "zod";
import {
  BADGE,
  CONTENT_SCHEMA,
  PLACE_ID,
  QA_CATEGORY,
  SITUATION,
  STEP_ID,
  TERM_ID,
  assetPath,
  iconKey,
  optionalText,
  optionalTextList,
  requiredText,
  requiredTextList,
} from "./schema-primitives";

const schemaVersion = z.literal(CONTENT_SCHEMA);

// ---------------------------------------------------------------------------------------------
// 3.1 steps.json
// ---------------------------------------------------------------------------------------------
export const stepSchema = z
  .object({
    id: z.enum(STEP_ID),
    stepNo: z.number().int().min(1).max(8),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    summaryTH: requiredText,
    summaryEN: optionalText,
    summaryAR: optionalText,
    badge: z.enum(BADGE),
    reciteRefs: requiredTextList.min(1),
    /** Parallel to reciteRefs (same length, index-aligned); stores du'a ids (DATA-MODEL §3.1). */
    audioRefs: z.array(z.string().nullable()),
    cautionNoteTH: optionalText,
    cautionNoteEN: optionalText,
    cautionNoteAR: optionalText,
    rulesLink: z.boolean(),
    illustration: assetPath.optional(),
  })
  .strict()
  .superRefine((s, ctx) => {
    if (s.id !== `step-${s.stepNo}`) ctx.addIssue({ code: "custom", message: `id must equal step-${s.stepNo}` });
    if (s.audioRefs.length !== s.reciteRefs.length) {
      ctx.addIssue({ code: "custom", path: ["audioRefs"], message: "audioRefs must be parallel to reciteRefs" });
    }
    if (s.badge === "caution" && !s.cautionNoteTH) {
      ctx.addIssue({ code: "custom", path: ["cautionNoteTH"], message: "caution badge requires cautionNoteTH" });
    }
  });
export const stepsFileSchema = z.object({ schema: schemaVersion, items: z.array(stepSchema) }).strict();
export type Step = z.infer<typeof stepSchema>;

// ---------------------------------------------------------------------------------------------
// 3.2 duas.json
// ---------------------------------------------------------------------------------------------
const arabicScript = /\p{Script=Arabic}/u;
const thaiScript = /\p{Script=Thai}/u;

export const duaSchema = z
  .object({
    id: z.string().regex(/^dua-[a-z0-9-]+$/),
    situations: z.array(z.enum(SITUATION)).min(1),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    arabic: requiredText,
    transliterationTH: optionalText,
    translationTH: requiredText,
    translationEN: optionalText,
    translationAR: optionalText,
    attributionTH: optionalText,
    attributionEN: optionalText,
    attributionAR: optionalText,
    /** Clip id (v1: == du'a id) or null when no clip is sourced (K-002 / US-4 edge case). */
    audioRef: z.string().regex(/^[a-z0-9-]+$/).nullable(),
    durationSec: z.number().int().min(1).optional(),
    sourceRef: requiredText,
    sourceUrl: z.string().url().startsWith("https://").optional(),
  })
  .strict()
  .superRefine((d, ctx) => {
    if (d.audioRef !== null && d.durationSec === undefined) {
      ctx.addIssue({ code: "custom", path: ["durationSec"], message: "durationSec is required when audioRef is set" });
    }
    // ME-3 script checks (DATA-MODEL §3.2). Only applied to real content: __DRAFT__ values are
    // exempt until T-014 so the Wave 0 shape test can run and the content test lists the drift.
    const isDraft = (v: string) => v.includes("__");
    if (!isDraft(d.arabic) && !arabicScript.test(d.arabic)) {
      ctx.addIssue({ code: "custom", path: ["arabic"], message: "arabic must contain Arabic script" });
    }
    if (!isDraft(d.translationTH) && !thaiScript.test(d.translationTH)) {
      ctx.addIssue({ code: "custom", path: ["translationTH"], message: "translationTH must contain Thai script" });
    }
  });
export const duasFileSchema = z.object({ schema: schemaVersion, items: z.array(duaSchema) }).strict();
export type Dua = z.infer<typeof duaSchema>;

// ---------------------------------------------------------------------------------------------
// 3.3 places.json
// ---------------------------------------------------------------------------------------------
export const placeSchema = z
  .object({
    id: z.enum(PLACE_ID),
    nameTH: requiredText,
    nameEN: optionalText,
    nameAR: optionalText,
    teaserTH: requiredText,
    teaserEN: optionalText,
    teaserAR: optionalText,
    doHereTH: requiredTextList.min(1),
    doHereEN: optionalTextList,
    doHereAR: optionalTextList,
    duaRef: z.string().regex(/^dua-[a-z0-9-]+$/).nullable(),
    duaLabelKey: z.string().optional(),
    guidanceTH: requiredText,
    guidanceEN: optionalText,
    guidanceAR: optionalText,
    noDuaQaRef: z.enum(QA_CATEGORY).nullable(),
    illustration: assetPath.optional(),
    mapUrl: z.string().url().startsWith("https://www.google.com/maps/").optional(),
  })
  .strict()
  .superRefine((p, ctx) => {
    if ((p.duaRef === null) !== (p.noDuaQaRef !== null)) {
      ctx.addIssue({ code: "custom", message: "duaRef === null ⇔ noDuaQaRef !== null" });
    }
  });
export const placesFileSchema = z.object({ schema: schemaVersion, items: z.array(placeSchema) }).strict();
export type Place = z.infer<typeof placeSchema>;

// ---------------------------------------------------------------------------------------------
// 3.4 lessons.json
// ---------------------------------------------------------------------------------------------
export const quizOptionSchema = z
  .object({
    textTH: requiredText,
    textEN: optionalText,
    textAR: optionalText,
    explanationTH: requiredText,
    explanationEN: optionalText,
    explanationAR: optionalText,
  })
  .strict();

export const quizQuestionSchema = z
  .object({
    questionTH: requiredText,
    questionEN: optionalText,
    questionAR: optionalText,
    options: z.array(quizOptionSchema).min(2).max(4),
    correctIndex: z.number().int().min(0),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (q.correctIndex >= q.options.length) {
      ctx.addIssue({ code: "custom", path: ["correctIndex"], message: "correctIndex out of range" });
    }
    const texts = q.options.map((o) => o.textTH.trim());
    if (new Set(texts).size !== texts.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "option textTH values must be unique" });
    }
  });

export const lessonSchema = z
  .object({
    id: z.string().regex(/^lesson-[a-z0-9-]+$/),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    titleTransliterationTH: optionalText,
    summaryTH: requiredText,
    summaryEN: optionalText,
    summaryAR: optionalText,
    estimatedMinutes: z.union([z.literal(2), z.literal(3)]),
    bodyTH: requiredTextList.min(1),
    bodyEN: optionalTextList,
    bodyAR: optionalTextList,
    /**
     * Optional inner layer rendered after the prose (S-9). Contemplative lessons may carry a
     * reflection and no prose body at all; a lesson must have at least one of the two.
     */
    reflectionTH: optionalTextList,
    reflectionEN: optionalTextList,
    reflectionAR: optionalTextList,
    illustration: assetPath.optional(),
    quiz: z.object({ questions: z.array(quizQuestionSchema).length(3) }).strict(),
  })
  .strict()
  .superRefine((l, ctx) => {
    const hasProse = l.bodyTH.length > 0;
    const hasReflection = Array.isArray(l.reflectionTH) && l.reflectionTH.length > 0;
    if (!hasProse && !hasReflection) {
      ctx.addIssue({ code: "custom", path: ["bodyTH"], message: "bodyTH or reflectionTH must be non-empty" });
    }
  });
export const lessonsFileSchema = z.object({ schema: schemaVersion, items: z.array(lessonSchema) }).strict();
export type Lesson = z.infer<typeof lessonSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type QuizOption = z.infer<typeof quizOptionSchema>;

// ---------------------------------------------------------------------------------------------
// 3.5 qa.json
// ---------------------------------------------------------------------------------------------
export const qaCategorySchema = z
  .object({
    id: z.enum(QA_CATEGORY),
    labelTH: requiredText,
    labelEN: optionalText,
    labelAR: optionalText,
    order: z.number().int().min(1).max(4),
  })
  .strict();

export const QA_REF_KIND = ["quran", "hadith", "fatwa", "fiqh"] as const;
export type QaRefKind = (typeof QA_REF_KIND)[number];

export const qaReferenceSchema = z
  .object({
    kind: z.enum(QA_REF_KIND),
    citationTH: requiredText,
    citationEN: optionalText,
    citationAR: optionalText,
    arabic: optionalText,
    summaryTH: requiredText,
    summaryEN: optionalText,
    summaryAR: optionalText,
  })
  .strict()
  .superRefine((ref, ctx) => {
    if (ref.arabic && !arabicScript.test(ref.arabic)) {
      ctx.addIssue({ code: "custom", path: ["arabic"], message: "arabic must contain Arabic script" });
    }
  });

export const qaQuestionSchema = z
  .object({
    id: z.string().regex(/^qa-[a-z0-9-]+$/),
    categoryId: z.enum(QA_CATEGORY),
    questionTH: requiredText,
    questionEN: optionalText,
    questionAR: optionalText,
    answerTH: requiredText,
    answerEN: optionalText,
    answerAR: optionalText,
    references: z.array(qaReferenceSchema).min(1),
    links: z
      .array(
        z.object({ key: z.literal("qa.goCompensation"), target: z.string().regex(/^qa-[a-z0-9-]+$/) }).strict(),
      )
      .optional(),
  })
  .strict()
  .superRefine((q, ctx) => {
    for (const link of q.links ?? []) {
      if (link.target === q.id) ctx.addIssue({ code: "custom", path: ["links"], message: "a question may not link to itself" });
    }
  });

export const qaFileSchema = z
  .object({ schema: schemaVersion, categories: z.array(qaCategorySchema), questions: z.array(qaQuestionSchema) })
  .strict();
export type QaCategory = z.infer<typeof qaCategorySchema>;
export type QaReference = z.infer<typeof qaReferenceSchema>;
export type QaQuestion = z.infer<typeof qaQuestionSchema>;

// ---------------------------------------------------------------------------------------------
// 3.6 conditions.json
// ---------------------------------------------------------------------------------------------
export const conditionSchema = z
  .object({
    id: z.string().regex(/^cond-[a-z0-9-]+$/),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    textTH: requiredText,
    textEN: optionalText,
    textAR: optionalText,
    icon: iconKey,
  })
  .strict();

export const prohibitionSchema = z
  .object({
    id: z.string().regex(/^proh-[a-z0-9-]+$/),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    teaserTH: requiredText,
    teaserEN: optionalText,
    teaserAR: optionalText,
    generalTH: requiredText,
    generalEN: optionalText,
    generalAR: optionalText,
    ifBrokenTH: requiredText,
    ifBrokenEN: optionalText,
    ifBrokenAR: optionalText,
    qaRef: z
      .object({
        categoryId: z.enum(QA_CATEGORY),
        questionId: z.string().regex(/^qa-[a-z0-9-]+$/).optional(),
      })
      .strict(),
    icon: iconKey,
  })
  .strict();

export const conditionsFileSchema = z
  .object({ schema: schemaVersion, conditions: z.array(conditionSchema).min(1), prohibitions: z.array(prohibitionSchema) })
  .strict();
export type Condition = z.infer<typeof conditionSchema>;
export type Prohibition = z.infer<typeof prohibitionSchema>;

// ---------------------------------------------------------------------------------------------
// 3.7 terms.json
// ---------------------------------------------------------------------------------------------
export const termSchema = z
  .object({
    id: z.enum(TERM_ID),
    termTH: requiredText,
    termEN: optionalText,
    termAR: optionalText,
    definitionTH: requiredText,
    definitionEN: optionalText,
    definitionAR: optionalText,
    aliases: optionalTextList,
    firstScreens: z.array(z.string()).optional(),
  })
  .strict();
export const termsFileSchema = z.object({ schema: schemaVersion, items: z.array(termSchema) }).strict();
export type Term = z.infer<typeof termSchema>;

// ---------------------------------------------------------------------------------------------
// 6.1 audio-manifest.json
// ---------------------------------------------------------------------------------------------
export const audioManifestItemSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    src: z.string().regex(/^\/audio\/[a-z0-9-]+\.mp3$/),
    durationSec: z.number().int().min(1).max(40),
    bytes: z
      .number()
      .int()
      .min(1)
      .max(320 * 1024),
    sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
    license: requiredText,
    credit: requiredText,
  })
  .strict()
  .refine((a) => a.src === `/audio/${a.id}.mp3`, "src must equal /audio/<id>.mp3");

export const audioManifestFileSchema = z
  .object({ schema: schemaVersion, codec: z.literal("mp3"), items: z.array(audioManifestItemSchema) })
  .strict();
export type AudioManifestItem = z.infer<typeof audioManifestItemSchema>;

// ---------------------------------------------------------------------------------------------
// 3.8 janazah.json — the funeral prayer sequence + the words mosques use to announce it.
// Not a fiqh ruling: content is explanatory only (note-not-ruling carries that framing).
// ---------------------------------------------------------------------------------------------
/** Which diagram the step renders (abstract line-art in `components/janazah/JanazahFigure`). */
export const JANAZAH_FIGURE = ["rows", "takbir", "folded", "salam"] as const;

/** Register of an announcement phrase — labels the chip, never ranks the terms. */
export const ANNOUNCEMENT_KIND = ["common", "formal", "colloquial", "arabic", "malay"] as const;

export const janazahStepSchema = z
  .object({
    id: z.string().regex(/^jnz-[a-z0-9-]+$/),
    order: z.number().int().min(1),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    bodyTH: requiredTextList.min(1),
    bodyEN: optionalTextList,
    bodyAR: optionalTextList,
    /** Invariant Arabic recitation shown as its own block (DESIGN principle 4). */
    arabic: optionalText,
    arabicTH: optionalText,
    noteTH: optionalText,
    noteEN: optionalText,
    noteAR: optionalText,
    figure: z.enum(JANAZAH_FIGURE),
  })
  .strict();

export const janazahAnnouncementSchema = z
  .object({
    id: z.string().regex(/^ann-[a-z0-9-]+$/),
    phraseTH: requiredText,
    /** Transliteration for readers who cannot read Thai script; the Thai phrase stays the headword. */
    phraseEN: optionalText,
    phraseAR: optionalText,
    literalTH: requiredText,
    literalEN: optionalText,
    literalAR: optionalText,
    usageTH: requiredText,
    usageEN: optionalText,
    usageAR: optionalText,
    kind: z.enum(ANNOUNCEMENT_KIND),
  })
  .strict();

export const janazahVirtueSchema = z
  .object({
    id: z.string().regex(/^virtue-[a-z0-9-]+$/),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    bodyTH: requiredText,
    bodyEN: optionalText,
    bodyAR: optionalText,
  })
  .strict();

export const janazahFileSchema = z
  .object({
    schema: schemaVersion,
    introTH: requiredText,
    introEN: optionalText,
    introAR: optionalText,
    steps: z.array(janazahStepSchema).min(1),
    announcements: z.array(janazahAnnouncementSchema).min(1),
    virtues: z.array(janazahVirtueSchema),
  })
  .strict()
  .superRefine((file, ctx) => {
    const orders = file.steps.map((step) => step.order);
    if (new Set(orders).size !== orders.length) {
      ctx.addIssue({ code: "custom", path: ["steps"], message: "step order values must be unique" });
    }
    const gather = (label: string, ids: string[]) => {
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({ code: "custom", path: [label], message: `${label} ids must be unique` });
      }
    };
    gather("steps", file.steps.map((step) => step.id));
    gather("announcements", file.announcements.map((item) => item.id));
    gather("virtues", file.virtues.map((virtue) => virtue.id));
  });
export type JanazahStep = z.infer<typeof janazahStepSchema>;
export type JanazahAnnouncement = z.infer<typeof janazahAnnouncementSchema>;
export type JanazahVirtue = z.infer<typeof janazahVirtueSchema>;
export type JanazahFile = z.infer<typeof janazahFileSchema>;

// ---------------------------------------------------------------------------------------------
// 3.9 adhkar.json — the morning/evening remembrances (adhkar al-sabah / al-masa).
// One record can serve both periods; morning- and evening-specific wordings are separate records
// because the Arabic text itself differs (أصبحنا / أمسينا). Thai transliteration is required here
// (unlike the v2 du'a screens, which dropped it): adhkar are recited verbatim, every day.
// ---------------------------------------------------------------------------------------------
export const ADHKAR_PERIOD = ["morning", "evening"] as const;
export type AdhkarPeriod = (typeof ADHKAR_PERIOD)[number];

export const adhkarItemSchema = z
  .object({
    id: z.string().regex(/^adhkar-[a-z0-9-]+$/),
    /** Which period(s) this wording belongs to. Shared wording is ONE record, never duplicated. */
    periods: z.array(z.enum(ADHKAR_PERIOD)).min(1).max(2),
    /** Reading order inside a period; unique per period (the file schema enforces it). */
    order: z.number().int().min(1),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    arabic: requiredText,
    /** Thai phonetic reading (คำอ่าน) — how the Arabic sounds, not a translation. */
    transliterationTH: requiredText,
    translationTH: requiredText,
    translationEN: optionalText,
    translationAR: optionalText,
    /** Prescribed repetitions (e.g. 3× al-Ikhlas, 100× subhan Allah). */
    repeat: z.number().int().min(1).max(1000),
    sourceRef: requiredText,
    sourceUrl: z.string().url().startsWith("https://").optional(),
    /** Same audio-manifest contract as du'as: the id names the row in audio-manifest.json. */
    audioRef: z.string().regex(/^[a-z0-9-]+$/).nullable(),
    durationSec: z.number().int().min(1).optional(),
  })
  .strict()
  .superRefine((item, ctx) => {
    if (item.audioRef !== null && item.durationSec === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["durationSec"],
        message: "durationSec is required when audioRef is set",
      });
    }
    const isDraft = (value: string) => value.includes("__");
    if (!isDraft(item.arabic) && !arabicScript.test(item.arabic)) {
      ctx.addIssue({ code: "custom", path: ["arabic"], message: "arabic must contain Arabic script" });
    }
    for (const field of ["transliterationTH", "translationTH"] as const) {
      if (!isDraft(item[field]) && !thaiScript.test(item[field])) {
        ctx.addIssue({ code: "custom", path: [field], message: `${field} must contain Thai script` });
      }
    }
    if (new Set(item.periods).size !== item.periods.length) {
      ctx.addIssue({ code: "custom", path: ["periods"], message: "periods must not repeat" });
    }
  });
export type AdhkarItem = z.infer<typeof adhkarItemSchema>;

export const adhkarFileSchema = z
  .object({
    schema: schemaVersion,
    introTH: requiredText,
    introEN: optionalText,
    introAR: optionalText,
    items: z.array(adhkarItemSchema).min(1),
  })
  .strict()
  .superRefine((file, ctx) => {
    const ids = file.items.map((item) => item.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "item ids must be unique" });
    }
    for (const period of ADHKAR_PERIOD) {
      const inPeriod = file.items.filter((item) => item.periods.includes(period));
      if (inPeriod.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["items"],
          message: `period "${period}" needs at least one item`,
        });
      }
      const orders = inPeriod.map((item) => item.order);
      if (new Set(orders).size !== orders.length) {
        ctx.addIssue({
          code: "custom",
          path: ["items"],
          message: `order values must be unique within period "${period}"`,
        });
      }
    }
  });
export type AdhkarFile = z.infer<typeof adhkarFileSchema>;

// ---------------------------------------------------------------------------------------------
// 3.10 articles.json — long-form reflective reading on /learn.
// One file per article; sections carry a title, a 4:3 illustration and an ordered block list.
// ---------------------------------------------------------------------------------------------
export const articleParagraphBlockSchema = z
  .object({
    type: z.literal("p"),
    textTH: requiredText,
  })
  .strict();

export const articleQuoteBlockSchema = z
  .object({
    type: z.literal("quote"),
    labelTH: requiredText,
    arabic: requiredText,
    transliterationTH: optionalText,
    translationTH: requiredText,
    referenceTH: optionalText,
  })
  .strict()
  .superRefine((block, ctx) => {
    if (!arabicScript.test(block.arabic)) {
      ctx.addIssue({ code: "custom", path: ["arabic"], message: "arabic must contain Arabic script" });
    }
    if (!thaiScript.test(block.translationTH)) {
      ctx.addIssue({ code: "custom", path: ["translationTH"], message: "translationTH must contain Thai script" });
    }
  });

export const articleBlockSchema = z.union([articleParagraphBlockSchema, articleQuoteBlockSchema]);
export type ArticleBlock = z.infer<typeof articleBlockSchema>;

export const articleSectionSchema = z
  .object({
    id: z.string().regex(/^s[0-9]+-[a-z0-9-]+$/),
    order: z.number().int().min(1),
    titleTH: requiredText,
    illustration: assetPath,
    blocks: z.array(articleBlockSchema).min(1),
  })
  .strict();
export type ArticleSection = z.infer<typeof articleSectionSchema>;

export const articleSchema = z
  .object({
    id: z.string().regex(/^article-[a-z0-9-]+$/),
    titleTH: requiredText,
    titleEN: optionalText,
    titleAR: optionalText,
    subtitleTH: requiredText,
    subtitleEN: optionalText,
    subtitleAR: optionalText,
    estimatedMinutes: z.number().int().min(1).max(60),
    hero: assetPath,
    sourceTH: requiredText,
    sections: z.array(articleSectionSchema).min(1),
  })
  .strict()
  .superRefine((article, ctx) => {
    const ids = article.sections.map((section) => section.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["sections"], message: "section ids must be unique" });
    }
    const orders = article.sections.map((section) => section.order);
    if (new Set(orders).size !== orders.length) {
      ctx.addIssue({ code: "custom", path: ["sections"], message: "section order values must be unique" });
    }
  });
export type Article = z.infer<typeof articleSchema>;

export const articlesFileSchema = z
  .object({
    schema: schemaVersion,
    items: z.array(articleSchema).min(1),
  })
  .strict()
  .superRefine((file, ctx) => {
    const ids = file.items.map((item) => item.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "article ids must be unique" });
    }
  });
export type ArticlesFile = z.infer<typeof articlesFileSchema>;
