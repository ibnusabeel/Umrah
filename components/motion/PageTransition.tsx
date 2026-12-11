"use client";

import { useEffect, useRef } from "react";
import { MOTION, loadGsap, prefersReducedMotion } from "@/lib/motion";

/**
 * Route-level entrance. Wrapped by app/template.tsx, so it re-mounts on every navigation.
 *
 * Only opacity is applied to the wrapper: a transform here would become the containing block for
 * the guide's sticky pager and the app's fixed bottom dock. The children marked [data-reveal] get
 * the movement instead, one page element at a time.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = root.current;
    if (!host || prefersReducedMotion()) return;

    let cancelled = false;
    let context: { revert: () => void } | null = null;

    void (async () => {
      const gsap = await loadGsap();
      if (cancelled || !host.isConnected) return;

      context = gsap.context(() => {
        gsap.fromTo(host, { opacity: 0 }, { opacity: 1, duration: 0.34, ease: MOTION.easeSoft });

        const blocks = Array.from(host.querySelectorAll<HTMLElement>("[data-reveal]"));
        if (blocks.length === 0) return;
        gsap.fromTo(
          blocks,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: MOTION.reveal,
            ease: MOTION.ease,
            stagger: MOTION.stagger,
            delay: 0.06,
            clearProps: "transform",
          },
        );
      }, host);
    })();

    return () => {
      cancelled = true;
      context?.revert();
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
