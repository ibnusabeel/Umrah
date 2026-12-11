/**
 * B-002 regression: a valid `ub.prep.v1` payload must survive hydration (DATA-MODEL §8.4).
 * Prep is sacrificial on *corruption*, not on every hydrate — the old merge discarded valid data.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { usePrepStore } from "@/stores/prep";

const valid = {
  state: {
    status: "ready",
    doneAt: "2026-10-19T05:00:00.000Z",
    missing: { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 },
  },
  version: 1,
};

beforeEach(() => {
  window.localStorage.clear();
  usePrepStore.setState({
    status: "none",
    doneAt: null,
    missing: { dua: 0, places: 0, lessons: 0, routes: 0, audio: 0 },
  });
});

describe("B-002 prep hydration", () => {
  it("restores a valid ready payload", async () => {
    window.localStorage.setItem("ub.prep.v1", JSON.stringify(valid));
    await usePrepStore.persist.rehydrate();
    const state = usePrepStore.getState();
    expect(state.status).toBe("ready");
    expect(state.doneAt).toBe(valid.state.doneAt);
  });

  it("falls back to defaults on corrupt fields without throwing", async () => {
    window.localStorage.setItem(
      "ub.prep.v1",
      JSON.stringify({ state: { status: "bogus", doneAt: 42, missing: { dua: -1, audio: "x" } }, version: 1 }),
    );
    await usePrepStore.persist.rehydrate();
    const state = usePrepStore.getState();
    expect(state.status).toBe("none");
    expect(state.doneAt).toBeNull();
    expect(state.missing.dua).toBe(0);
    expect(state.missing.audio).toBe(0);
  });
});
