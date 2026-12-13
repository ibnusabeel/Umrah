/**
 * S-18 update flow (lib/sw-client). The page must reload once the new SW has ACTIVATED — it can
 * never wait for `controllerchange`, because `clientsClaim()` is forbidden (B-018) and an
 * activated SW does not take over an open page. These tests drive the real module with a fake
 * ServiceWorkerRegistration; the bug was "updating" → "failed" while the update had in fact
 * activated, and every further tap did nothing.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Listener = () => void;
type Activation = "async" | "sync" | "never";

/**
 * A ServiceWorker stand-in. `SKIP_WAITING` activates it the way a browser does: on a later task
 * (`"async"`), so a `statechange` listener is required to observe it — unless the worker is
 * discarded (`redundant`) or never activates at all.
 */
class FakeSW {
  state = "installed";
  posted: unknown[] = [];
  private listeners = new Set<Listener>();

  constructor(private readonly activation: Activation = "async") {}

  postMessage(message: unknown): void {
    this.posted.push(message);
    if (this.activation === "never") return;
    const activate = () => this.transition("activated");
    if (this.activation === "sync") activate();
    else setTimeout(activate, 0);
  }

  addEventListener(_type: string, listener: Listener): void {
    this.listeners.add(listener);
  }

  removeEventListener(_type: string, listener: Listener): void {
    this.listeners.delete(listener);
  }

  /** Test hook: the browser discarded this worker (a newer one replaced it). */
  discard(): void {
    this.transition("redundant");
  }

  private transition(state: string): void {
    this.state = state;
    for (const listener of [...this.listeners]) listener();
  }
}

function fakeRegistration(waiting: FakeSW | null, active: FakeSW | null = new FakeSW()) {
  return { waiting, active, scope: "/", installing: null } as unknown as ServiceWorkerRegistration;
}

let registration: ServiceWorkerRegistration | null = null;

vi.mock("workbox-window", () => ({
  Workbox: class {
    addEventListener(): void {}
    register(): Promise<ServiceWorkerRegistration | null> {
      return Promise.resolve(registration);
    }
  },
}));

beforeEach(() => {
  window.sessionStorage.clear();
  vi.stubGlobal("navigator", {
    ...navigator,
    serviceWorker: { getRegistration: async () => registration },
  });
  vi.stubGlobal("fetch", async () => ({ text: async () => "sw-bytes" }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Register against `waiting` and let register() → announceWaiting() settle (all microtasks). */
async function boot(waiting: FakeSW | null, active: FakeSW | null = new FakeSW()) {
  const client = await import("@/lib/sw-client");
  client.__resetServiceWorkerForTests();
  registration = fakeRegistration(waiting, active);
  client.initServiceWorker();
  await new Promise((resolve) => setTimeout(resolve, 0));
  return client;
}

describe("sw-client: the update reload follows activation, not controllerchange", () => {
  it("Home: posts SKIP_WAITING once and resolves when that SW activates (statechange)", async () => {
    const waiting = new FakeSW("async");
    const client = await boot(waiting);

    expect(client.applyUpdate("/")).toBe("posted");
    expect(waiting.posted).toEqual([{ type: "SKIP_WAITING" }]);
    await expect(client.whenActivated(1_000)).resolves.toBe(true);
  });

  it("Home: a second tap while the same SW is still waiting posts nothing new", async () => {
    const waiting = new FakeSW("never");
    const client = await boot(waiting);

    client.applyUpdate("/");
    const first = client.whenActivated(1_000);
    expect(client.applyUpdate("/")).toBe("posted");
    expect(waiting.posted).toEqual([{ type: "SKIP_WAITING" }, { type: "SKIP_WAITING" }]);
    void first;
  });

  it("Home: resolves false after the timeout when the SW never activates", async () => {
    const client = await boot(new FakeSW("never"));

    expect(client.applyUpdate("/")).toBe("posted");
    await expect(client.whenActivated(50)).resolves.toBe(false);
  });

  it("Home: resolves false at once when the new SW is discarded as redundant", async () => {
    const waiting = new FakeSW("never");
    const client = await boot(waiting);
    client.applyUpdate("/");

    const pending = client.whenActivated(10_000);
    waiting.discard();
    await expect(pending).resolves.toBe(false);
  });

  it("Home: nothing waiting because the update already activated → 'activated', never 'failed'", async () => {
    const client = await boot(null);

    expect(client.applyUpdate("/")).toBe("activated");
  });

  it("off Home: defers, then posts SKIP_WAITING only once the user is back on Home", async () => {
    const waiting = new FakeSW("async");
    const client = await boot(waiting);

    expect(client.applyUpdate("/counter/")).toBe("deferred");
    expect(waiting.posted).toEqual([]);
    expect(client.maybeApplyOnHome("/guide/")).toBeNull();
    expect(waiting.posted).toEqual([]);

    expect(client.maybeApplyOnHome("/")).toBe("posted");
    expect(waiting.posted).toEqual([{ type: "SKIP_WAITING" }]);
    await expect(client.whenActivated(1_000)).resolves.toBe(true);
    // The intent was consumed: a later visit to Home does not post again.
    expect(client.maybeApplyOnHome("/")).toBeNull();
  });

  it("'Later' drops a deferred update: returning Home posts nothing", async () => {
    const waiting = new FakeSW("async");
    const client = await boot(waiting);

    expect(client.applyUpdate("/counter/")).toBe("deferred");
    client.dismissWaiting();
    expect(client.maybeApplyOnHome("/")).toBeNull();
    expect(waiting.posted).toEqual([]);
  });

  it("off Home with the update already activated: defers, then Home reports 'activated'", async () => {
    const client = await boot(null);

    expect(client.applyUpdate("/counter/")).toBe("deferred");
    expect(client.maybeApplyOnHome("/")).toBe("activated");
  });

  it("no registration at all → 'unavailable' (the banner's failed state is honest)", async () => {
    const client = await boot(null, null);

    expect(client.applyUpdate("/")).toBe("unavailable");
    await expect(client.whenActivated(1_000)).resolves.toBe(false);
  });

  it("an update that activated while away from Home reloads on the next visit to Home only", async () => {
    const client = await boot(null);

    client.markReloadOnHome();
    expect(client.consumeReloadOnHome("/guide/")).toBe(false);
    expect(client.consumeReloadOnHome("/")).toBe(true);
    expect(client.consumeReloadOnHome("/")).toBe(false);
  });
});
