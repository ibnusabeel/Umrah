/**
 * QA — D-010 no-audio v1 contract (SPEC §C-5, DESIGN rev9 C-30/C-31; narrowed by D-012).
 *
 * Guards the audio-absent release state:
 *   - obsolete no-recording notices are absent from application source;
 *   - no component names an audio section in offline-preparation copy;
 *   - CREDITS has one not-sourced row per du'a record and no clip.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { I18nProvider } from "@/components/system/I18nProvider";
import { DuaCard } from "@/components/dua/DuaCard";
import type { Dua } from "@/lib/schemas";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const FIXTURE: Dua = {
  id: "dua-fixture",
  situations: ["tawaf"],
  titleTH: "ดุอาทดสอบ",
  arabic: "بِسْمِ اللَّهِ",
  translationTH: "ด้วยพระนามของอัลลอฮ์",
  audioRef: null,
  sourceRef: "test fixture",
};

const withLang = (lang: "th" | "en" | "ar", node: React.ReactNode) =>
  render(
    <I18nProvider lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      {node}
    </I18nProvider>,
  );

function sourceFiles(dir: string): string[] {
  const root = resolve(process.cwd(), dir);
  const out: string[] = [];
  for (const name of readdirSync(root)) {
    const full = join(root, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(join(dir, name)));
    else if ([".ts", ".tsx"].includes(extname(name))) out.push(full);
  }
  return out;
}

describe("D-010 static guards", () => {
  it("keeps the former no-audio copy out of all application sources", () => {
    const forbidden = [/เวอร์ชันนี้ยังไม่มีเสียงอ่านที่บันทึกไว้/, /recorded recitation/];
    const hits: string[] = [];
    for (const file of [...sourceFiles("app"), ...sourceFiles("components"), ...sourceFiles("lib")]) {
      const text = readFileSync(file, "utf8");
      for (const pattern of forbidden) if (pattern.test(text)) hits.push(`${file} :: ${pattern}`);
    }
    expect(hits).toEqual([]);
  });

  it("keeps required preparation section keys out of application components", () => {
    const forbidden = [/prep\.missing\.audio/, /prep\.section\.audio/];
    const hits: string[] = [];
    for (const file of [...sourceFiles("app"), ...sourceFiles("components")]) {
      const text = readFileSync(file, "utf8");
      for (const pattern of forbidden) {
        if (pattern.test(text)) hits.push(`${file} :: ${pattern}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("the prepare walk never names an audio section", () => {
    // D-010: v1 ships no audio pack, so a prepared device must never be described as holding one.
    // `routes.offline` / `routes.prepare` are ordinary built pages (T-040/T-042) and may be linked.
    const hits: string[] = [];
    for (const file of [...sourceFiles("app"), ...sourceFiles("components")]) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/prep\.section\.([a-zA-Z.]+)/g)) {
        if (match[1].startsWith("audio")) hits.push(`${file} :: ${match[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("CREDITS records one not-sourced row per du'a, no clip row and no media file ships", () => {
    const credits = readFileSync(resolve(process.cwd(), "public", "audio", "CREDITS.md"), "utf8");
    const section = credits.split("## Not sourced")[1]?.split("## Licensing note")[0] ?? "";
    const rows = section.split("\n").filter((line) => line.startsWith("| `dua-"));
    // T-037 expanded the library past the D-010 census; completeness is per record, not a count.
    const records = (JSON.parse(readFileSync(resolve(process.cwd(), "data", "duas.json"), "utf8")) as {
      items: { id: string }[];
    }).items;
    expect(rows).toHaveLength(records.length);
    expect(credits).not.toMatch(/\.mp3/i);

    const media = readdirSync(resolve(process.cwd(), "public", "audio")).filter((name) =>
      /\.(mp3|wav|ogg|m4a|aac)$/i.test(name),
    );
    expect(media).toEqual([]);
  });
});
