#!/usr/bin/env node
// Vendor the OFL woff2 subsets of the two DESIGN font families into public/fonts/ and enforce
// the font budget. (T-003; re-cut in the v2 redesign; Arabic face replaced in D-012.)
//
// The app has exactly two families:
//   · Sarabun          — Thai + Latin UI (400 / 600 / 700)
//   · Scheherazade New — Arabic content and Arabic UI chrome (400 / 700)
// Why public/: next-pwa precaches public/** by default (nothing else), so a font copied here is
// offline-ready with no extra manifest entry. Runs before `next build` (see package.json).
// The Arabic cut ships in the `arabic` unicode subset only: no UI string outside Arabic script is
// rendered in it, and the Latin subset would add payload for glyphs Sarabun already covers.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sarabunSrc = join(root, "node_modules", "@fontsource", "sarabun", "files");
const arabicSrc = join(root, "node_modules", "@fontsource", "scheherazade-new", "files");
const sarabunPkg = join(root, "node_modules", "@fontsource", "sarabun");
const arabicPkg = join(root, "node_modules", "@fontsource", "scheherazade-new");
const to = join(root, "public", "fonts");
// 6 Sarabun cuts + 2 Scheherazade New cuts. Budget raised from 260 KB in D-012: the owner asked
// for Scheherazade New, whose Arabic subset is ~78 KB at 400 and ~87 KB at 700 against Hussaini
// Nastaleeq's ~44 KB single cut. 440 KB keeps the total under half a megabyte offline.
const BUDGET_BYTES = 440 * 1024;

const files = [
  "sarabun-thai-400-normal.woff2",
  "sarabun-thai-600-normal.woff2",
  "sarabun-thai-700-normal.woff2",
  "sarabun-latin-400-normal.woff2",
  "sarabun-latin-600-normal.woff2",
  "sarabun-latin-700-normal.woff2",
].map((name) => ({ src: join(sarabunSrc, name), dest: join(to, name) }));

for (const weight of ["400", "700"]) {
  const name = `scheherazade-new-arabic-${weight}-normal.woff2`;
  files.push({ src: join(arabicSrc, name), dest: join(to, name) });
}

mkdirSync(to, { recursive: true });
for (const { src, dest } of files) {
  if (!existsSync(src)) {
    console.error(`[fonts] missing source ${src} — run npm install`);
    process.exit(1);
  }
  copyFileSync(src, dest);
}

// Both families are SIL OFL 1.1, which requires the licence text to travel with the webfonts.
// Ship it next to them so the obligation is satisfied by the same single step that vendors them.
for (const { src, dest } of [
  { src: join(sarabunPkg, "LICENSE"), dest: join(to, "LICENSE-Sarabun.txt") },
  { src: join(arabicPkg, "LICENSE"), dest: join(to, "LICENSE-ScheherazadeNew.txt") },
]) {
  if (existsSync(src)) copyFileSync(src, dest);
  else console.warn(`[fonts] no licence text at ${src}`);
}

// Remove cuts a previous design vendored and this one no longer ships (the Nastaleeq TTF pair
// from v2), so the budget reflects the shipped payload rather than leftover files.
for (const name of readdirSync(to)) {
  if (name.endsWith(".woff2") && !files.some((file) => file.dest.endsWith(name))) {
    console.warn(`[fonts] dropping stale ${name}`);
    rmSync(join(to, name));
  }
}

let total = 0;
for (const name of readdirSync(to)) {
  if (name.endsWith(".woff2")) total += statSync(join(to, name)).size;
}
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`[fonts] ${files.length} woff2 -> public/fonts (${kb(total)} total, budget ${kb(BUDGET_BYTES)})`);
if (total > BUDGET_BYTES) {
  console.error(`[fonts] OVER BUDGET by ${kb(total - BUDGET_BYTES)} — subset or drop a weight`);
  process.exit(1);
}
