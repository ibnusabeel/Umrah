"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const FRAMEWORK_CONTAINER = "next-route-announcer";
const FRAMEWORK_ANNOUNCER_ID = "__next-route-announcer__";

/**
 * Neutralise Next 14's App Router announcer (B-017).
 *
 * `next/dist/client/components/app-router-announcer.js` appends a `<next-route-announcer>` custom
 * element to `<body>` and puts a `<div id="__next-route-announcer__" role="alert"
 * aria-live="assertive">` inside its open shadow root. DESIGN §Accessibility bans assertive live
 * regions and reserves `role="alert"` for S-22. A document stylesheet cannot reach into a shadow
 * root, so the fix is to strip the announcement attributes from the node itself (the global CSS
 * rule is only a belt-and-braces fallback for any non-shadow injection).
 */
function silenceFrameworkAnnouncer(): boolean {
  const container = document.getElementsByTagName(FRAMEWORK_CONTAINER)[0] as HTMLElement | undefined;
  const node = container?.shadowRoot?.getElementById(FRAMEWORK_ANNOUNCER_ID);
  if (!node) return false;
  node.removeAttribute("role");
  node.removeAttribute("aria-live");
  node.removeAttribute("aria-atomic");
  node.hidden = true;
  return true;
}

/**
 * Polite route announcer (replaces the framework's assertive one).
 * Announcing navigation is useful in a client-rendered SPA, so route changes are announced with
 * `role="status" aria-live="polite"` instead of dropping the announcement entirely. The first
 * load is skipped — the browser already announces the document, and a live region must not fire
 * on mount. The title is read on a macrotask so AppShell's `applyLocale` effect has set the
 * destination title first.
 */
export function RouteAnnouncer() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const [message, setMessage] = useState("");

  useEffect(() => {
    // B-021: the observer stays armed for the component's lifetime. Next re-creates the announcer
    // node on a router remount, and a client-side navigation can re-append the host; disconnecting
    // after the first success would let a later assertive node survive silently.
    const observedRoots = new WeakSet<Node>();
    const shadowObservers: MutationObserver[] = [];

    const observeShadowRoot = () => {
      const container = document.getElementsByTagName(FRAMEWORK_CONTAINER)[0] as HTMLElement | undefined;
      const root = container?.shadowRoot;
      if (!root || observedRoots.has(root)) return;
      observedRoots.add(root);
      const shadowObserver = new MutationObserver(() => {
        silenceFrameworkAnnouncer();
      });
      // childList+subtree catches a re-created announcer div inside the existing shadow root.
      shadowObserver.observe(root, { childList: true, subtree: true });
      shadowObservers.push(shadowObserver);
    };

    const arm = () => {
      observeShadowRoot();
      silenceFrameworkAnnouncer();
    };

    arm();
    const bodyObserver = new MutationObserver(arm);
    bodyObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      bodyObserver.disconnect();
      for (const observer of shadowObservers) observer.disconnect();
    };
  }, []);

  // Re-silence after every client-side route change (the observer is already armed above).
  useEffect(() => {
    silenceFrameworkAnnouncer();
  }, [pathname]);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    const id = window.setTimeout(() => {
      const heading = document.querySelector("h1")?.textContent?.trim() ?? "";
      setMessage(document.title || heading);
    }, 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </div>
  );
}
