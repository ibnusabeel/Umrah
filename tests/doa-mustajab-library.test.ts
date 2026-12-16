import { describe, expect, it } from "vitest";
import { duas as mustajabDuas } from "@/lib/doa-mustajab-library";
import { duas as allDuas } from "@/lib/data";
import { PREP_DUA_IDS } from "@/lib/prep-manifest.generated";
import { duaSchema } from "@/lib/schemas";

describe("doa-mustajab library extraction (/dua/)", () => {
  it("extracts all 151 numbered du'as from the manual transcription in order", () => {
    expect(mustajabDuas).toHaveLength(151);
    expect(mustajabDuas[0]?.id).toBe("dua-mustajab-1");
    expect(mustajabDuas[150]?.id).toBe("dua-mustajab-151");
    for (let i = 0; i < 151; i += 1) {
      expect(mustajabDuas[i]?.id).toBe(`dua-mustajab-${i + 1}`);
    }
  });

  it("produces strict schema-valid Dua records with Arabic, Thai meaning, and source citation", () => {
    for (const dua of mustajabDuas) {
      const parsed = duaSchema.safeParse(dua);
      expect(parsed.success, `${dua.id}: ${parsed.success ? "" : JSON.stringify(parsed.error.issues)}`).toBe(true);
      expect(dua.translationTH).not.toMatch(/\[|\]/);
      expect(dua.sourceRef.length).toBeGreaterThan(5);
    }
  });

  it("keeps the offline prep manifest synchronized with the full du'a library", () => {
    expect([...PREP_DUA_IDS]).toEqual(allDuas.map((dua) => dua.id));
  });

  it("gives du'a #24 the family-righteousness purpose title and keeps nabi Ibrahim as its attribution", () => {
    const dua24 = mustajabDuas.find((dua) => dua.id === "dua-mustajab-24");
    expect(dua24?.titleTH).toContain("ดุอาอ์ขอให้ครอบครัวเราเป็นคนดี");
    expect(dua24?.attributionTH).toContain("ดุอาอ์ของนบีอิบรอฮีม");
  });
});
