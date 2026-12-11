import { manualPages, type ManualPage } from "./doa-book-manual";
import { duaTitle } from "./doa-mustajab-names";

/**
 * Reading model for the manual transcription of `doamustajab.pdf`.
 *
 * The page images were transcribed by hand (Arabic + Thai) into
 * `data/doa-mustajab-manual.json`. This module only reshapes those fields for the
 * reader: it never pairs an Arabic paragraph with a Thai entry unless both came
 * from the same page, and it keeps the review status untouched.
 */

export type DuaEntry = {
  /** Printed du'a number when the page shows one; pages that continue a du'a have none. */
  num: string | null;
  /** Thai translation split on the printed ayah separators (" | "). */
  segments: string[];
  /** Trailing source reference, e.g. "[จากซูเราะฮฺอัลฟาติหะฮฺ อายะฮฺที่ 1-7]". */
  citation: string | null;
  /** Printed title of this du'a from the book's own contents page, when it has one. */
  title: string | null;
};

export type ArabicBlock = {
  /** Printed du'a number that opens the paragraph, when the page shows one. */
  num: string | null;
  text: string;
};

export type DuaPage = {
  page: number;
  label: string;
  /** Book-given name, e.g. "ดุอาอุของนบีอาดัมและนางเฮาวาอ์" (null when the source has no title). */
  title: string | null;
  /** Du'a numbers printed on this page, in reading order (may be empty on a continuation page). */
  numbers: string[];
  status: "draft" | "image-checked";
  arabic: string[];
  /** Arabic paragraphs split on their printed du'a number (appendix pages number every item). */
  arabicBlocks: ArabicBlock[];
  entries: DuaEntry[];
  notes: string[];
  preview: string;
  previewIsArabic: boolean;
  /** How this page's text was produced and whether it was checked against the image. */
  provenance: string;
  hasArabic: boolean;
  hasThai: boolean;
};

export type DuaSearchHit = {
  page: number;
  label: string;
  title: string | null;
  numbers: string[];
  preview: string;
  previewIsArabic: boolean;
  status: DuaPage["status"];
  hasThai: boolean;
};

const CITATION = /\s*\[([^\]]+)\]\s*$/;
const LEADING_NUMBER = /^(\d{1,3})[.)\u066B]?\s+(.*)$/;
const BARE_NUMBER = /^(\d{1,3})$/;
const FOOTNOTE = /^(\d{1,3})\.\s+\S/;

function splitCitation(text: string): { body: string; citation: string | null } {
  const match = text.match(CITATION);
  if (!match) return { body: text.trim(), citation: null };
  return { body: text.slice(0, match.index).trim(), citation: match[1].trim() };
}

function pushEntry(entries: DuaEntry[], num: string | null, text: string) {
  const { body, citation } = splitCitation(text);
  if (!body) return;
  entries.push({
    num,
    segments: body.split(/\s*\|\s*/).filter(Boolean),
    citation,
    title: duaTitle(num),
  });
}

/** Splits the Thai column into numbered entries plus the page footnotes. */
export function parseThaiColumn(raw: string): { entries: DuaEntry[]; notes: string[] } {
  const entries: DuaEntry[] = [];
  const notes: string[] = [];
  let pending: string | null = null;

  for (const rawLine of raw.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    if (FOOTNOTE.test(line)) {
      notes.push(line);
      continue;
    }
    if (BARE_NUMBER.test(line)) {
      pending = line;
      continue;
    }
    const leading = line.match(LEADING_NUMBER);
    if (leading && !pending) {
      pushEntry(entries, leading[1], leading[2]);
      continue;
    }
    if (pending) {
      pushEntry(entries, pending, line);
      pending = null;
      continue;
    }
    // A page may start mid-du'a: keep the line as an unnumbered continuation.
    pushEntry(entries, null, line);
  }

  return { entries, notes };
}

const ARABIC_ITEM_NUMBER = /^(\d{1,3})[.)]?\s+(\S.*)$/s;

function splitArabicNumber(paragraph: string): ArabicBlock {
  const match = paragraph.match(ARABIC_ITEM_NUMBER);
  if (!match) return { num: null, text: paragraph };
  return { num: match[1], text: match[2] };
}

function arabicParagraphs(raw: string): string[] {
  return raw
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function makePage(manual: ManualPage): DuaPage | null {
  const arabic = arabicParagraphs(manual.arabic);
  const arabicBlocks = arabic.map(splitArabicNumber);
  const { entries, notes } = parseThaiColumn(manual.thai);
  const hasArabic = arabic.length > 0;
  const hasThai = entries.length > 0;
  if (!hasArabic && !hasThai) return null;

  const firstThai = entries.find((entry) => entry.segments.length > 0);
  const thaiNumbers = entries.map((entry) => entry.num).filter((num): num is string => Boolean(num));
  const arabicNumbers = arabicBlocks.map((block) => block.num).filter((num): num is string => Boolean(num));
  // Arabic-only pages keep their numbering in the Arabic column itself.
  const numbers = thaiNumbers.length > 0 ? thaiNumbers : arabicNumbers;
  const titles = entries.map((entry) => entry.title).filter((title): title is string => Boolean(title));
  const uniqueTitles = titles.filter((title, index) => titles.indexOf(title) === index);
  const firstNumberedArabic = arabicBlocks.find((block) => block.num !== null);
  const previewSource = firstThai?.segments[0] ?? firstNumberedArabic?.text ?? arabic[0] ?? "";
  return {
    page: manual.page,
    label: String(manual.page),
    title: uniqueTitles.length > 0 ? uniqueTitles.slice(0, 2).join(" · ") : null,
    numbers,
    status: manual.reviewStatus === "image-checked" ? "image-checked" : "draft",
    arabic,
    arabicBlocks,
    entries,
    notes,
    preview: previewSource.slice(0, 140),
    previewIsArabic: !firstThai && hasArabic,
    provenance: manual.reviewNote?.trim() ?? "",
    hasArabic,
    hasThai,
  };
}

export const duaPages: DuaPage[] = manualPages
  .map(makePage)
  .filter((page): page is DuaPage => page !== null)
  .sort((a, b) => a.page - b.page);

export const duaStats = {
  total: duaPages.length,
  checked: duaPages.filter((page) => page.status === "image-checked").length,
  draft: duaPages.filter((page) => page.status === "draft").length,
  arabicOnly: duaPages.filter((page) => page.hasArabic && !page.hasThai).length,
  thaiOnly: duaPages.filter((page) => page.hasThai && !page.hasArabic).length,
};

/** 1-based PDF page numbers with no manual text, merged into "from–to" ranges. */
export function missingRanges(totalPages = 139): string[] {
  const present = new Set(duaPages.map((page) => page.page));
  const ranges: string[] = [];
  let start: number | null = null;
  for (let page = 1; page <= totalPages; page += 1) {
    if (present.has(page)) {
      if (start !== null) {
        ranges.push(start === page - 1 ? String(start) : `${start}–${page - 1}`);
        start = null;
      }
    } else if (start === null) {
      start = page;
    }
  }
  if (start !== null) ranges.push(start === totalPages ? String(start) : `${start}–${totalPages}`);
  return ranges;
}

const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function normalizeForSearch(value: string): string {
  return value
    .replace(ARABIC_MARKS, "")
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/[\u200B-\u200F\u202A-\u202E]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Searches only the transcribed pages (Arabic, Thai, citations, page number). */
export function searchDuaPages(query: string): DuaSearchHit[] {
  const needle = normalizeForSearch(query);
  if (!needle) return [];
  const hits: DuaSearchHit[] = [];

  for (const page of duaPages) {
    const text = normalizeForSearch(
      [
        page.arabic.join(" "),
        page.entries.map((entry) => `${entry.segments.join(" ")} ${entry.citation ?? ""}`).join(" "),
        page.notes.join(" "),
        page.title ?? "",
      ].join(" "),
    );
    const matchesText = text.includes(needle);
    const digits = needle.replace(/^0+/, "");
    const matchesNumber = digits === page.label || (digits.length > 0 && page.numbers.includes(digits));
    if (!matchesText && !matchesNumber) continue;
    hits.push({
      page: page.page,
      label: page.label,
      title: page.title,
      numbers: page.numbers,
      preview: page.preview,
      previewIsArabic: page.previewIsArabic,
      status: page.status,
      hasThai: page.hasThai,
    });
  }

  return hits;
}

export function duaPageByNumber(page: number): DuaPage | undefined {
  return duaPages.find((item) => item.page === page);
}