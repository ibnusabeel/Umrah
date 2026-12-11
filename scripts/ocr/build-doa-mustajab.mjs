/**
 * Rebuild data/doa-mustajab.json from the OCR dump of the printed book.
 *
 * Input:  ../.ocr/raw_ocr.json (page text + per-line boxes/confidence produced by
 *         iapp/OpenThai2.2-OCR-Text-20261127 on 300 dpi page renders; see scripts/ocr/README.md).
 * Output: data/doa-mustajab.json (consumed by lib/doa-book.ts, rendered at /dua/mustajab/).
 *
 * Rules encoded here, measured against the actual book (139 pages, single Thai column):
 * - printed page number: short numeric string centred near x≈1160 of a 2550 px render → page.label
 * - running captions "15. ดุอาอุของ…" live in the bottom margin → data.toc (numbers snap to a
 *   sequential run because OCR sometimes drops a digit, e.g. 41 printed as "4")
 * - citation footnotes in the bottom margin → page.footnotes
 * - everything else in reading order → page.text
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const inputPath = process.argv[2] ?? path.resolve(repo, "../../.ocr/raw_ocr.json");
const outPath = path.join(repo, "data/doa-mustajab.json");

const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const TITLE_RE = /^(\d{1,2})\s*[.\s]\s*(ดุอาอ|ดุอาอุ|การพร่ำขอ|อิกติบาส)/;
const FN_RE = /^\d{1,2}\.\s/;

const pages = [];
const titles = [];

for (const p of raw.pages) {
  const lines = [...p.lines].sort((a, b) => a.bbox[1] - b.bbox[1] || a.bbox[0] - b.bbox[0]);
  const body = [];
  const footnotes = [];
  let label = null;
  const confs = [];

  for (const l of lines) {
    const text = l.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const [x0, y0, x1, y1] = l.bbox;
    const w = x1 - x0;
    const h = y1 - y0;
    if (w > 2200 && h < 12) continue; // decorative border rules
    if (y0 < 150) continue; // top border band
    confs.push(l.conf ?? 0);
    if (/^[0-9OoIlQ°]{1,4}$/.test(text) && w < 260 && x0 > 900 && x0 < 1400) {
      label = label ?? text;
      continue;
    }
    if (TITLE_RE.test(text) && text.length < 120) {
      titles.push({ page: p.page, y: y0, text });
      continue;
    }
    if (y0 > 2380 && FN_RE.test(text)) {
      footnotes.push(text);
      continue;
    }
    body.push(text);
  }

  const text = body.reduce((acc, cur) => {
    if (!acc) return cur;
    return acc + (/[A-Za-z0-9]$/.test(acc) && /^[A-Za-z0-9]/.test(cur) ? " " : "") + cur;
  }, "");

  pages.push({
    page: p.page,
    label: label ?? String(p.page),
    text,
    footnotes,
    confidence: confs.length ? Math.round((confs.reduce((s, c) => s + c, 0) / confs.length) * 1000) / 1000 : 0,
  });
}

const toc = [];
let expected = 15;
for (const t of titles.sort((a, b) => a.page - b.page || a.y - b.y)) {
  const m = TITLE_RE.exec(t.text);
  const parsed = m ? Number(m[1]) : NaN;
  const no = parsed === expected ? parsed : expected;
  toc.push({ no, title: t.text.replace(/^\d{1,2}\s*[.\s]\s*/, "").trim(), page: t.page });
  expected = no + 1;
}

const book = {
  id: "doa-mustajab",
  title: "ดุอาอมุสตะญาบ",
  subtitle: "จากอัลกุรอานและแบบฉบับรอซูล สำหรับอ่านในโอกาสต่าง ๆ (โดยเฉพาะในเดือนรอมฎอน ฤดูกาลฮัจญ์และอุมเราะฮ)",
  compiler: "ผศ.ดร.อิสมาอีลลุตฟี จะปะกียา",
  translator: "อับดุลกอเดร หาโส๊ะ",
  reviewers: ["นัศรุลลอฮ ต็อยยิบ", "อนัส แสงอารี"],
  forewordBy: "ดร.อับดุลลอฮ บิน อับดุลมุหสิน อัตตุรกีย์",
  edition: "พิมพ์ครั้งที่ 6 รอมฎอน 1439",
  publisher: "WAQAF Madinah Al-Salam",
  sourcePdf: "doamustajab.pdf",
  totalPages: pages.length,
  bodyChars: pages.reduce((s, p) => s + p.text.length, 0),
  toc,
  pages,
  ocr: {
    engine: "iapp/OpenThai2.2-OCR-Text-20261127",
    modelUrl: "https://huggingface.co/iapp/OpenThai2.2-OCR-Text-20261127",
    dpi: 300,
    renderedAt: "2026-12-09",
    meanConfidence: Math.round((pages.reduce((s, p) => s + p.confidence, 0) / pages.length) * 1000) / 1000,
    note: "โมเดล OCR รองรับภาษาไทยและอังกฤษ แต่ไม่รองรับอาหรับ; อักษร ﷺ อาจถูก OCR เป็นอักษรไทยแบบสุ่ม จึงต้องตรวจทานก่อนเผยแพร่",
  },
  note: "ข้อความถอดจากภาพสแกนด้วย OCR อัตโนมัติ ไม่ใช่การทวนสอบโดยผู้เชี่ยวชาญ ใช้สำหรับค้นหา/อ่านประกอบ ควรอ้างอิงฉบับพิมพ์เมื่อนำไปใช้ทางศาสนา",
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(book, null, 2), "utf8");
console.log("wrote", outPath, "pages", pages.length, "toc", toc.length, "chars", book.bodyChars);
