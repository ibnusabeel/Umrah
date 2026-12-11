/**
 * Persisted-state migrations (DATA-MODEL §7.2): progress is salvaged field by field, prefs and
 * prep are sacrificial. These are the pure functions the stores' `merge` uses.
 */
import { describe, expect, it } from "vitest";
import { salvageBookmarks, salvagePrep, salvagePrefs, salvageProgress } from "@/lib/migrations/persist-migrations";

describe("salvageProgress", () => {
  it("clamps counters to 0..7 and drops unknown or duplicate step ids", () => {
    expect(salvageProgress({ tawaf: 12, sai: -3, stepsDone: ["step-2", "step-2", "step-9", "x"] })).toEqual({
      tawaf: 7,
      sai: 0,
      stepsDone: ["step-2"],
      hydratedAt: null,
    });
  });

  it("accepts legacy numeric step ids and sorts them", () => {
    expect(salvageProgress({ stepsDone: [3, 1] }).stepsDone).toEqual(["step-1", "step-3"]);
  });

  it("returns an empty patch for non-objects", () => {
    expect(salvageProgress(null)).toEqual({});
    expect(salvageProgress("nope")).toEqual({});
  });
});

describe("salvagePrefs", () => {
  it("accepts only enum members", () => {
    expect(salvagePrefs({ lang: "ar", theme: "dark" })).toEqual({ lang: "ar", theme: "dark" });
    expect(salvagePrefs({ lang: "fr", theme: "blue" })).toEqual({});
    expect(salvagePrefs(undefined)).toEqual({});
  });
});

describe("salvagePrep", () => {
  it("keeps valid fields and drops invalid ones (B-002)", () => {
    expect(salvagePrep({ status: "ready" })).toEqual({ status: "ready" });
    expect(salvagePrep({ status: "bogus", doneAt: 12 })).toEqual({});
    expect(salvagePrep(null)).toEqual({});
    expect(salvagePrep({ missing: { dua: -1, audio: "x" } })).toEqual({
      missing: { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 },
    });
  });

  it("accepts a parseable doneAt and drops an unparseable one (B-014)", () => {
    const iso = "2026-10-19T06:00:00.000Z";
    expect(salvagePrep({ status: "ready", doneAt: iso })).toEqual({ status: "ready", doneAt: iso });
    expect(salvagePrep({ status: "ready", doneAt: "yesterday" })).toEqual({ status: "ready" });
    expect(salvagePrep({ status: "ready", doneAt: "" })).toEqual({ status: "ready" });
    expect(salvagePrep({ status: "ready", doneAt: 12 })).toEqual({ status: "ready" });
    expect(salvagePrep({ status: "ready", doneAt: null })).toEqual({ status: "ready", doneAt: null });
  });
});

describe("salvageBookmarks", () => {
  it("keeps valid known du'a IDs deduplicated in order and drops unknown entries", () => {
    expect(
      salvageBookmarks({
        duaIds: ["dua-zamzam", "dua-talbiyah", "dua-zamzam", "unknown-id", 123],
      }),
    ).toEqual({
      duaIds: ["dua-zamzam", "dua-talbiyah"],
    });
  });

  it("keeps valid Mustajab page numbers sorted and deduplicated", () => {
    expect(
      salvageBookmarks({
        mustajabPages: [25, 19, 25, 9999, "not-a-page"],
      }),
    ).toEqual({
      mustajabPages: [19, 25],
    });
  });

  it("returns an empty patch for non-objects", () => {
    expect(salvageBookmarks(null)).toEqual({});
    expect(salvageBookmarks("bad")).toEqual({});
  });
});
