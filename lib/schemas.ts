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
    translationTH: requiredText,
    translationEN: optionalText,
    translationAR: optionalText,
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
