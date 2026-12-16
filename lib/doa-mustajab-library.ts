import { manualPages } from "@/lib/doa-book-manual";
import { transliterateArabicToThai } from "@/lib/arabic-transliteration";
import { mustajabCatalog } from "@/lib/doa-mustajab-catalog";
import { duaTitle as bookDuaTitle } from "@/lib/doa-mustajab-names";
import type { Dua } from "@/lib/schemas";

/**
 * Extracts all 151 numbered du'as (pages 20–117) plus the opening Ta'awwudh
 * from `data/doa-mustajab-manual.json` into first-class `Dua` records for `/dua/`.
 *
 * Pages 118–135 in the PDF are the Arabic-only pocket recap of these same 151 du'as;
 * pages 20–117 carry both the clean Arabic text and the complete Thai translation + citation.
 */

/** PDF pages whose leading Arabic paragraph (`AR[0]`) continues the previous page's du'a. */
const ARABIC_CONTINUATION_PAGES = new Set([
  25, 26, 39, 43, 55, 57, 61, 74, 81, 100, 104, 109, 111, 113,
]);

const FOOTNOTE_HEADER = /^เชิงอรรถ\s+/;
const FOOTNOTE_DOT = /^\d{1,3}\.\s+/;
const FOOTNOTE_BARE_TITLE = /^\d{1,3}\s+ดุอาอ/;
const BARE_NUMBER = /^\d{1,3}$/;
const LEADING_NUMBER = /^(\d{1,3})\s+(.+)$/;
const SUPERSCRIPTS = /[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g;
const THAI_COMBINING = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
const MID_WORD_TAIL = /(?:เป็น|บรรดา|จาก|ใน|การ|ดำรง|แสง|ของ|ทำให้|ให้|ขอ|ผู้ทรง|พระองค์|อยู่|กับ|มุฮัมมัด)$/;

function joinThaiParts(parts: string[]): string {
  let acc = "";
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    if (!acc) {
      acc = part;
      continue;
    }
    const noSpace =
      MID_WORD_TAIL.test(acc) &&
      !part.startsWith("โอ้อัลลอฮ") &&
      !part.startsWith("[") &&
      !part.startsWith("อายะฮ");
    acc += (noSpace ? "" : " ") + part;
  }
  return acc;
}

function summarizeOpening(text: string, maxChars = 56): string {
  const cleaned = text.replace(/^[“"'\s]+/, "").replace(/[”"']+/g, "").trim();
  if (cleaned.length <= maxChars) return cleaned;

  const spaceCut = cleaned.lastIndexOf(" ", maxChars);
  if (spaceCut >= 24) return `${cleaned.slice(0, spaceCut).trim()}…`;

  let cut = maxChars;
  while (cut < cleaned.length && THAI_COMBINING.test(cleaned[cut])) cut += 1;
  return `${cleaned.slice(0, cut).trim()}…`;
}

function cleanThaiAndSources(raw: string): { text: string; source: string } {
  const sources: string[] = [];
  const withoutCitations = raw
    .replace(/\s*\|\s*\[([^\]]+)\]/g, (_, cite: string) => {
      const cleaned = cite.replace(SUPERSCRIPTS, "").replace(/\s+/g, " ").trim();
      if (cleaned) sources.push(cleaned);
      return "";
    })
    .replace(/\s*\[([^\]]+)\]\s*$/g, (_, cite: string) => {
      const cleaned = cite.replace(SUPERSCRIPTS, "").replace(/\s+/g, " ").trim();
      if (cleaned) sources.push(cleaned);
      return "";
    });

  const text = withoutCitations
    .replace(SUPERSCRIPTS, "")
    .replace(/\s*\|\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return { text, source: sources.join("; ") };
}

function isSecondCitationContinuation(pageNo: number, body: string): boolean {
  return (
    ((pageNo === 39 || pageNo === 62) && body.includes("อิกติบาส")) ||
    (pageNo === 102 && body.startsWith("โอ้อัลลอฮฺ โปรดอภัยฉัน เมตตาฉัน และนำฉันเข้าสวนสวรรค์ชั้นสูงสุด"))
  );
}

function buildEntries(): Dua[] {
  const bodyPages = manualPages.filter((item) => item.page >= 20 && item.page <= 117);

  const arabicEntries: string[] = [];
  for (const page of bodyPages) {
    const paragraphs = page.arabic
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    paragraphs.forEach((paragraph, index) => {
      if (index === 0 && ARABIC_CONTINUATION_PAGES.has(page.page) && arabicEntries.length > 0) {
        arabicEntries[arabicEntries.length - 1] = `${arabicEntries[arabicEntries.length - 1]} ${paragraph}`;
      } else {
        arabicEntries.push(paragraph);
      }
    });
  }

  const thaiEntries: string[] = [];
  let currentParts: string[] = [];
  const flush = () => {
    if (currentParts.length > 0) {
      thaiEntries.push(joinThaiParts(currentParts));
      currentParts = [];
    }
  };

  for (const page of bodyPages) {
    for (const rawLine of page.thai.split(/\n+/)) {
      const line = rawLine.trim();
      if (
        !line ||
        FOOTNOTE_HEADER.test(line) ||
        FOOTNOTE_DOT.test(line) ||
        FOOTNOTE_BARE_TITLE.test(line)
      ) {
        continue;
      }
      if (BARE_NUMBER.test(line)) {
        flush();
        continue;
      }
      const leading = LEADING_NUMBER.exec(line);
      let body = line;
      if (leading) {
        flush();
        body = leading[2].trim();
      }
      if (currentParts.length === 0 && thaiEntries.length > 0 && isSecondCitationContinuation(page.page, body)) {
        thaiEntries[thaiEntries.length - 1] = `${thaiEntries[thaiEntries.length - 1]} ${body}`;
        continue;
      }
      currentParts.push(body);
      if (/\[[^\]]+\]\s*$/.test(body) && !body.includes("สัญลักษณ์อ่านไม่ชัด")) {
        flush();
      }
    }
  }
  flush();

  const count = Math.min(arabicEntries.length, thaiEntries.length);
  const items: Dua[] = [];

  for (let index = 0; index < count; index += 1) {
    const number = String(index + 1);
    const arabic = arabicEntries[index]?.trim() ?? "";
    const { text, source } = cleanThaiAndSources(thaiEntries[index] ?? "");
    if (!arabic || !text) continue;

    const catalog = mustajabCatalog[number];
    const namedTitle = bookDuaTitle(number);
    const title = catalog?.titleTH ?? namedTitle ?? summarizeOpening(text);
    const titleEN = catalog?.titleEN ?? `Du'a Mustajab #${number}`;
    items.push({
      id: `dua-mustajab-${number}`,
      situations: ["mustajab"],
      titleTH: `${title} · ${number}`,
      titleEN,
      arabic,
      transliterationTH: transliterateArabicToThai(arabic),
      translationTH: text,
      attributionTH: catalog?.speakerTH ?? "ดุอามุสตาญาบ",
      attributionEN: catalog?.speakerEN ?? "Du'a Mustajab",
      audioRef: null,
      sourceRef: source ? `${source} (ดุอามุสตาญาบ บทที่ ${number})` : `หนังสือดุอามุสตาญาบ บทที่ ${number}`,
    });
  }

  return items;
}

export const duas: Dua[] = buildEntries();
