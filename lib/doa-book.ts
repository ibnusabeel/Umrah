/**
 * The "ดุอาอมุสตะญาบ" book edition that ships with the app.
 *
 * Provenance: data/doa-mustajab.json is produced by Thai OCR of the scanned edition
 * (doamustajab.pdf, 139 pages) with iapp/OpenThai2.2-OCR-Text-20261127 at 300 dpi — see
 * \`.ocr/build_book.mjs\` for the page/toc reconstruction, and the header comment of the JSON for
 * per-page confidence.
 *
 * Why it is NOT in \`lib/data.ts\`: the dua content model (\`duaSchema\`) requires an Arabic script
 * field and a Persian/Arabic translation. OCR does not reliably capture Arabic; manual
 * transcription is kept separately and indexed by PDF page.
 */
import { z } from "zod";
import rawBook from "@/data/doa-mustajab.json";

const doaPageSchema = z
  .object({
    page: z.number().int().positive(),
    label: z.string().min(1),
    text: z.string(),
    footnotes: z.array(z.string()),
    confidence: z.number().min(0).max(1),
  })
  .strict();

export const doaBookEntrySchema = z
  .object({
    no: z.number().int().positive(),
    title: z.string().min(1),
    page: z.number().int().positive(),
  })
  .strict();

export const doaBookSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    compiler: z.string().min(1),
    translator: z.string().min(1),
    reviewers: z.array(z.string().min(1)),
    forewordBy: z.string().min(1),
    edition: z.string().min(1),
    publisher: z.string().min(1),
    sourcePdf: z.string().min(1),
    totalPages: z.number().int().positive(),
    bodyChars: z.number().int().nonnegative(),
    toc: z.array(doaBookEntrySchema).min(1),
    pages: z.array(doaPageSchema).min(1),
    ocr: z
      .object({
        engine: z.string().min(1),
        modelUrl: z.string().url(),
        dpi: z.number().int().positive(),
        renderedAt: z.string().min(1),
        meanConfidence: z.number().min(0).max(1),
        note: z.string().min(1),
      })
      .strict(),
    note: z.string().min(1),
  })
  .strict();

export type DoaBook = z.infer<typeof doaBookSchema>;
export type DoaBookEntry = z.infer<typeof doaBookEntrySchema>;
export type DoaPage = z.infer<typeof doaPageSchema>;

const parsed = doaBookSchema.safeParse(rawBook);
if (!parsed.success) {
  // The book is bundled at build time; a shape break is a build bug, not a runtime condition.
  // Log and keep serving the typed import so the reader never white-screens the pilgrim.
  console.error("doa-mustajab.json does not match doaBookSchema", parsed.error.issues.slice(0, 5));
}

export const doaBook: DoaBook = parsed.success ? parsed.data : (rawBook as unknown as DoaBook);

/** First and last page numbers that carry body text (the tail of the PDF is blank/ad pages). */
export const doaBookPageNumbers: number[] = doaBook.pages.filter((page) => page.text.length > 0).map((page) => page.page);

export type DoaSearchHit = {
  page: number;
  label: string;
  /** ±60 chars around the first match. */
  snippet: string;
};

const SNIPPET_RADIUS = 60;

/** Literal (case-insensitive) search over the transcription; Thai has no case, so this is exact. */
export function searchDoaBook(rawQuery: string): DoaSearchHit[] {
  const query = rawQuery.trim().toLowerCase();
  if (query.length === 0) return [];
  const hits: DoaSearchHit[] = [];
  for (const page of doaBook.pages) {
    const haystack = page.text.toLowerCase();
    const at = haystack.indexOf(query);
    if (at === -1) continue;
    const start = Math.max(0, at - SNIPPET_RADIUS);
    const end = Math.min(page.text.length, at + query.length + SNIPPET_RADIUS);
    const snippet = (start > 0 ? "…" : "") + page.text.slice(start, end) + (end < page.text.length ? "…" : "");
    hits.push({ page: page.page, label: page.label, snippet });
  }
  return hits;
}

export function doaBookPage(pageNumber: number): DoaPage | undefined {
  return doaBook.pages.find((page) => page.page === pageNumber);
}
