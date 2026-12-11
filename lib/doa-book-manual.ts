import { z } from "zod";
import rawPages from "@/data/doa-mustajab-manual.json";

/** Page numbers are 1-based PDF page numbers, matching the OCR dataset. */
export const manualPageSchema = z.object({
  page: z.number().int().min(1).max(139),
  arabic: z.string(),
  thai: z.string(),
  reviewStatus: z.enum(["draft", "image-checked"]).optional(),
  reviewNote: z.string().optional(),
}).strict();

export const manualPagesSchema = z.array(manualPageSchema).superRefine((pages, ctx) => {
  const seen = new Set<number>();
  pages.forEach(({ page }, index) => {
    if (seen.has(page)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [index, "page"], message: "Duplicate page" });
    seen.add(page);
  });
});

export type ManualPage = z.infer<typeof manualPageSchema>;
const parsed = manualPagesSchema.safeParse(rawPages);
if (!parsed.success) console.error("Invalid manual transcription", parsed.error.issues);
export const manualPages: ManualPage[] = parsed.success
  ? parsed.data.slice().sort((a, b) => a.page - b.page)
  : [];
