/**
 * Counter write-surface guards (TASKS T-011 DoD; QA GAP-15).
 * DATA-MODEL §8.2 / I-15: only increment, decrement, resetCounter, toggleStep and
 * resetAllProgress may write `ub.progress.v1`, and each touches only its documented keys.
 * A component may never bypass them with `useProgressStore.setState`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { useProgressStore } from "@/stores/progress";

const initialState = { tawaf: 0, sai: 0, stepsDone: [] as string[], hydrated: true, hydratedAt: 1 };
const snapshot = () => {
  const s = useProgressStore.getState();
  return { tawaf: s.tawaf, sai: s.sai, stepsDone: s.stepsDone };
};

beforeEach(() => useProgressStore.setState(initialState));

describe("the five progress writers and nothing else", () => {
  it("exposes exactly the five mutators", () => {
    const actions = Object.entries(useProgressStore.getState())
      .filter(([, value]) => typeof value === "function")
      .map(([key]) => key)
      .sort();
    expect(actions).toEqual(["decrement", "increment", "resetAllProgress", "resetCounter", "toggleStep"]);
  });

  it("increment / decrement / resetCounter touch only the named counter", () => {
    useProgressStore.setState({ tawaf: 3, sai: 2, stepsDone: ["step-1"] });
    useProgressStore.getState().increment("tawaf");
    expect(snapshot()).toEqual({ tawaf: 4, sai: 2, stepsDone: ["step-1"] });
    useProgressStore.getState().decrement("tawaf");
    expect(snapshot()).toEqual({ tawaf: 3, sai: 2, stepsDone: ["step-1"] });
    useProgressStore.getState().resetCounter("sai");
    expect(snapshot()).toEqual({ tawaf: 3, sai: 0, stepsDone: ["step-1"] });
  });

  it("toggleStep touches only stepsDone", () => {
    useProgressStore.setState({ tawaf: 4, sai: 3 });
    useProgressStore.getState().toggleStep(2);
    expect(snapshot()).toEqual({ tawaf: 4, sai: 3, stepsDone: ["step-2"] });
    useProgressStore.getState().toggleStep(2);
    expect(snapshot()).toEqual({ tawaf: 4, sai: 3, stepsDone: [] });
  });

  it("resetAllProgress clears counters and steps, nothing else", () => {
    useProgressStore.setState({ tawaf: 5, sai: 4, stepsDone: ["step-1"] });
    useProgressStore.getState().resetAllProgress();
    expect(snapshot()).toEqual({ tawaf: 0, sai: 0, stepsDone: [] });
  });

  it("no module outside stores/progress.ts calls useProgressStore.setState", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
      });
    const files = ["app", "components", "lib", "stores"]
      .flatMap((dir) => walk(dir))
      .filter((file) => file.endsWith(".ts") || file.endsWith(".tsx"))
      .filter((file) => !file.replace(/\\/g, "/").endsWith("stores/progress.ts"));

    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/useProgressStore\.setState/);
    }
  });

  it("the −1 gate the UI actually runs is decrementOfferable (B-015)", () => {
    const source = readFileSync(join("components", "counter", "CounterScreen.tsx"), "utf8");
    // Both the handler and the disabled state must go through the B-005 rule, not an inline copy.
    expect(source).toMatch(/decrementOfferable\(current\)/);
    expect(source).toMatch(/decrementOfferable\(value\)/);
    expect(source).not.toMatch(/(?:current|value)\s*<=\s*0/);
  });
});
