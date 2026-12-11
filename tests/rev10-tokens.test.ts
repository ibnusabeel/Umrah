/**
 * rev10 readability foundation guards (T-034; DESIGN rev10 §Typography/§10.1/§10.6).
 *
 * The computed-weight and layout gates live in `tests/e2e/rev10-type.spec.ts`; this file is the
 * static backstop. It fails if a px type/geometry class or an unhosted weight sneaks back in, and
 * it pins the token contract the Arabic override and the measure depend on.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (file: string): string => readFileSync(resolve(root, file), "utf8");
const tokens = read("styles/tokens.css");

/** The `:root { ... }` block that holds the base scale (not the theme blocks). */
function blockAfter(source: string, selector: string): string {
  const start = source.indexOf(selector);
  expect(start, `${selector} missing`).toBeGreaterThanOrEqual(0);
  const open = source.indexOf("{", start);
  const close = source.indexOf("}", open);
  expect(open).toBeGreaterThan(start);
  expect(close).toBeGreaterThan(open);
  return source.slice(open + 1, close);
}

function declarations(block: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    map.set(match[1], match[2].trim());
  }
  return map;
}

/**
 * `--type-h1`/`-h2`/`-h3` contain digits, so the class must allow `[a-z0-9-]`. A letters-only class
 * silently skipped the whole heading tier and the counts below still passed on the tail of the
 * scale — a guard that under-counts is worse than no guard.
 */
const TYPE_SIZE = /^--type-[a-z0-9-]+$/;
const isTypeSize = (name: string): boolean => TYPE_SIZE.test(name) && !name.endsWith("-lh");

const base = declarations(blockAfter(tokens, ":root {"));
const arabic = declarations(blockAfter(tokens, 'html[lang="ar"]'));
const thai = declarations(blockAfter(tokens, 'html[lang="th"]'));

const walk = (dir: string, out: string[] = []): string[] => {
  for (const entry of readdirSync(resolve(root, dir))) {
    const rel = join(dir, entry);
    const abs = resolve(root, rel);
    if (statSync(abs).isDirectory()) walk(rel, out);
    else if (/\.(tsx?|css)$/.test(entry)) out.push(rel);
  }
  return out;
};

describe("rev10 type tokens", () => {
  it("keeps every --type-* size in rem so browser text scaling works", () => {
    const sizes = [...base.entries()].filter(([name]) => isTypeSize(name));
    expect(sizes.length).toBe(12);
    for (const [name, value] of sizes) {
      expect(value, `${name} must not use px`).not.toMatch(/\dpx/);
      expect(value, `${name} must be rem or a rem clamp`).toMatch(/rem/);
    }
    expect(base.get("--type-reading")).toBe("1.25rem");
    expect(base.get("--type-reading-lh")).toBe("1.9");
  });

  it("pairs every Arabic size override with its line-height (ARCH D10-2)", () => {
    // DESIGN rev10's Arabic override touches exactly seven sizes (reading, body, body-sm, label,
    // caption, h2, h3); the base-only counter/display/h1/arabic-* tokens keep their TH/EN values.
    const arabicSizes = [...arabic.keys()].filter((name) => isTypeSize(name));
    expect(arabicSizes.length).toBe(7);
    for (const name of arabicSizes) {
      expect(arabic.get(`${name}-lh`), `${name} override has no ${name}-lh`).toBeDefined();
    }
  });

  it("exposes only hosted weight tokens", () => {
    expect(base.get("--fw-regular")).toBe("400");
    expect(base.get("--fw-strong")).toBe("600");
    expect(base.get("--fw-arabic")).toBe("400");
    // D-012: Scheherazade New ships 400 + 700, so Arabic regains a true bold hierarchy. "strong"
    // steps to 600 to match the Thai/Latin label weight (a 700 Arabic run reads heavier than its
    // Sarabun equivalent); "display" keeps the full 700 for the scripture-size steps.
    expect(arabic.get("--fw-strong")).toBe("600");
    expect(arabic.get("--fw-display")).toBe("700");
    expect(base.get("--font-ar-weight")).toBe("var(--fw-arabic)");
  });

  it("uses the language-dependent measure and the rev10 layout bands", () => {
    expect(base.get("--measure-body")).toBe("60ch");
    expect(thai.get("--measure-body")).toBe("34em");
    expect(arabic.get("--measure-body")).toBe("var(--measure-arabic)");
    expect(base.get("--measure-arabic")).toBe("34em");
    expect(base.get("--nav-bar-h")).toBe("5.25rem");
    expect(base.get("--app-bar-h")).toBe("4rem");
    expect(base.get("--sticky-bar-h")).toBe("var(--app-bar-h)");
    expect(base.get("--tap-min")).toBe("2.75rem");
    expect(base.get("--tap-comfortable")).toBe("3.5rem");
    expect(base.get("--tap-primary")).toBe("3.75rem");
    expect(base.get("--tap-chip")).toBe("3rem");
  });

  it("scales content max in rem below the 1280 breakpoint", () => {
    expect(tokens).toContain("--content-max: 45rem;");
    expect(tokens).toContain("--content-max: 52.5rem;");
    expect(tokens).not.toMatch(/--content-max:\s*\d+px/);
  });
});

describe("rev10 class sweep", () => {
  const sourceFiles = [...walk("components"), ...walk("app")];

  it("contains no unhosted weight or italic utility", () => {
    const banned = /\b(font-bold|font-medium|font-light|font-thin|italic)\b|\[font-weight:/;
    const hits = sourceFiles.filter((file) => banned.test(read(file)));
    expect(hits).toEqual([]);
  });

  it("contains no arbitrary px text or min-size class", () => {
    const banned = /\btext-\[[0-9.]+px\]|\bmin-h-\[[0-9.]+px\]|\bmin-w-\[[0-9.]+px\]/;
    const hits = sourceFiles.filter((file) => banned.test(read(file)));
    expect(hits).toEqual([]);
  });

  it("maps Tailwind to the token contract", () => {
    const config = read("tailwind.config.ts");
    expect(config).toMatch(/counter:\s*\[[^\]]*fontWeight:\s*"var\(--fw-display\)"/);
    expect(config).toMatch(/label:\s*\[[^\]]*fontWeight:\s*"var\(--fw-strong\)"/);
    expect(config).toContain('prose: "var(--measure-body)"');
    expect(config).toContain('touch: "var(--tap-min)"');
    expect(config).toContain('primary: "var(--tap-primary)"');
  });

  it("forbids synthesized bold/oblique and Arabic letter-spacing in the base layer", () => {
    const globals = read("app/globals.css");
    expect(globals).toContain("font-synthesis: none;");
    expect(globals).toMatch(/\.arabic\s*\{[^}]*letter-spacing:\s*normal/);
    expect(globals).toMatch(/\.arabic\s*\{[^}]*font-weight:\s*var\(--font-ar-weight\)/);
  });
});
