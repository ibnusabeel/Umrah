/**
 * Route + direction helpers (T-002, T-008 prerequisites).
 * Every internal URL must come from `lib/routes.ts` with a trailing slash (ARCH §Build & deploy 4,
 * DATA-MODEL X debate-5 C-2 — one URL producer).
 */
import { describe, expect, it } from "vitest";
import { routes, OFFLINE_FALLBACK_ROUTE } from "@/lib/routes";
import { arrowKeyToStep, dirSign, isRtl, nextSide, swipeToStep } from "@/lib/dir";

describe("routes() — one URL producer, always trailing-slashed", () => {
  it("returns the documented route set", () => {
    expect(routes.home).toBe("/");
    expect(routes.guide()).toBe("/guide/");
    expect(routes.guide(3)).toBe("/guide/?step=3");
    expect(routes.guide("next")).toBe("/guide/?step=next");
    expect(routes.counter()).toBe("/counter/");
    expect(routes.counter("sai")).toBe("/counter/?mode=sai");
    expect(routes.more).toBe("/more/");
    expect(routes.settings).toBe("/settings/");
    expect(routes.rules).toBe("/rules/");
    expect(routes.qa()).toBe("/qa/");
    expect(routes.qa({ cat: "cat-ihram" })).toBe("/qa/?cat=cat-ihram");
  });

  it("appends a trailing slash to every id route", () => {
    const urls = [
      routes.lesson("lesson-ihram"),
      routes.quiz("lesson-ihram"),
      routes.result("lesson-ihram"),
      routes.place("place-safa"),
      routes.duaLibrary("dua-safa"),
    ];
    for (const url of urls) expect(url.endsWith("/"), url).toBe(true);
    expect(routes.duaLibrary("dua-safa", 5)).toBe("/dua/dua-safa/?from=step:5");
  });

  it("encodes ids and keeps the offline fallback out of the prepare sections", () => {
    expect(routes.place("a b")).toBe("/places/a%20b/");
    expect(routes.prepSections).toHaveLength(8);
    expect(routes.prepSections).not.toContain("offline");
    expect(OFFLINE_FALLBACK_ROUTE).toBe("/offline/");
    expect(routes.serviceWorkerOfflineFallback).toBe(OFFLINE_FALLBACK_ROUTE);
  });
});

describe("dir helpers (K-004)", () => {
  it("knows which languages are RTL", () => {
    expect(isRtl("ar")).toBe(true);
    expect(isRtl("th")).toBe(false);
    expect(dirSign("ar")).toBe(-1);
    expect(dirSign("th")).toBe(1);
  });

  it("places Next on the inline-end side", () => {
    expect(nextSide("th")).toBe("right");
    expect(nextSide("ar")).toBe("left");
  });

  it("ArrowRight targets the control visually on the right (DESIGN §RTL)", () => {
    expect(arrowKeyToStep("ArrowRight", "th")).toBe("next");
    expect(arrowKeyToStep("ArrowLeft", "th")).toBe("previous");
    expect(arrowKeyToStep("ArrowRight", "ar")).toBe("previous");
    expect(arrowKeyToStep("ArrowLeft", "ar")).toBe("next");
  });

  it("a swipe toward the Next side advances", () => {
    expect(swipeToStep(120, "th")).toBe("next");
    expect(swipeToStep(-120, "th")).toBe("previous");
    expect(swipeToStep(-120, "ar")).toBe("next");
    expect(swipeToStep(120, "ar")).toBe("previous");
    expect(swipeToStep(0, "th")).toBeNull();
  });
});
