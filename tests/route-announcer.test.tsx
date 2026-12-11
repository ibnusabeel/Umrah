/**
 * B-017 — Next 14's App Router announcer (`role="alert"`, `aria-live="assertive"`) must not
 * survive hydration (DESIGN §Accessibility: zero assertive; `role="alert"` only on S-22).
 * RouteAnnouncer neutralises the framework node inside its shadow root and replaces the
 * announcement with a polite `role="status"` region.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { RouteAnnouncer } from "@/components/system/RouteAnnouncer";

const pathnameMock = vi.hoisted(() => ({ value: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock.value,
}));

afterEach(() => {
  document.querySelectorAll("next-route-announcer").forEach((el) => el.remove());
  document.title = "";
});

function createFrameworkAnnouncer(): HTMLElement {
  const container = document.createElement("next-route-announcer");
  const shadow = container.attachShadow({ mode: "open" });
  const node = document.createElement("div");
  node.id = "__next-route-announcer__";
  node.setAttribute("role", "alert");
  node.setAttribute("aria-live", "assertive");
  node.setAttribute("aria-atomic", "true");
  shadow.appendChild(node);
  document.body.appendChild(container);
  return node;
}

describe("RouteAnnouncer (B-017)", () => {
  it("strips the framework announcer's role/aria-live even though it lives in a shadow root", async () => {
    const { unmount } = render(<RouteAnnouncer />);
    const node = createFrameworkAnnouncer();
    await waitFor(() => expect(node).not.toHaveAttribute("aria-live"));
    expect(node).not.toHaveAttribute("role");
    expect(node).not.toHaveAttribute("aria-atomic");
    expect(node.hidden).toBe(true);
    unmount();
  });

  it("silences an announcer that was injected before the component mounted", () => {
    const node = createFrameworkAnnouncer();
    render(<RouteAnnouncer />);
    expect(node).not.toHaveAttribute("aria-live");
    expect(node).not.toHaveAttribute("role");
  });

  it("stays armed: silences an announcer re-created after the first success (B-021)", async () => {
    const { unmount } = render(<RouteAnnouncer />);
    const first = createFrameworkAnnouncer();
    await waitFor(() => expect(first).not.toHaveAttribute("aria-live"));

    // Simulate a router remount: the host and its shadow root are replaced after the first fix.
    document.querySelectorAll("next-route-announcer").forEach((element) => element.remove());
    const second = createFrameworkAnnouncer();
    await waitFor(() => expect(second).not.toHaveAttribute("aria-live"));
    expect(second).not.toHaveAttribute("role");
    unmount();
  });

  it("stays armed: silences an announcer div re-created inside the same shadow root (B-021)", async () => {
    const { unmount } = render(<RouteAnnouncer />);
    const first = createFrameworkAnnouncer();
    await waitFor(() => expect(first).not.toHaveAttribute("aria-live"));

    const shadow = first.parentNode as ShadowRoot;
    first.remove();
    const replacement = document.createElement("div");
    replacement.id = "__next-route-announcer__";
    replacement.setAttribute("role", "alert");
    replacement.setAttribute("aria-live", "assertive");
    shadow.appendChild(replacement);

    await waitFor(() => expect(replacement).not.toHaveAttribute("aria-live"));
    expect(replacement).not.toHaveAttribute("role");
    unmount();
  });

  it("announces client-side route changes politely, but not the first load", async () => {
    pathnameMock.value = "/";
    const { rerender, unmount } = render(<RouteAnnouncer />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status.textContent).toBe("");

    document.title = "ตัวนับรอบ · Umrah Buddy";
    pathnameMock.value = "/counter/";
    rerender(<RouteAnnouncer />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(status).toHaveTextContent("ตัวนับรอบ · Umrah Buddy");
    unmount();
  });

  it("renders no assertive live region and no role=alert of its own", () => {
    render(<RouteAnnouncer />);
    expect(document.querySelectorAll('[aria-live="assertive"]')).toHaveLength(0);
    expect(document.querySelectorAll('[role="alert"]')).toHaveLength(0);
  });
});
