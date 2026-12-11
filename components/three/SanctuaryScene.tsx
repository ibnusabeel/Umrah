"use client";

import { useEffect, useRef } from "react";
import type { ScenePreset } from "@/lib/three/builders";
import { cn } from "@/lib/utils";

type Props = {
  preset: ScenePreset;
  /** 0..1 — used by the orbit and path scenes to light up what the user has already done. */
  progress?: number;
  step?: number;
  total?: number;
  /** hero = one big object on a card, band = wide decorative header. */
  quality?: "hero" | "band";
  className?: string;
};

/**
 * The single WebGL surface in the app. Everything 3D goes through this component so the renderer
 * rules live in one place: one context per instance, no context before it is on screen, no
 * animation while off screen, and a frozen frame when the user asks for reduced motion.
 *
 * If WebGL is unavailable the CSS fallback underneath simply stays visible, and the page still
 * reads correctly — the scene is decoration, never information.
 */
export function SanctuaryScene({ preset, progress = 0, step = 1, total = 8, quality = "hero", className }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ progress, step, total });
  const redrawRef = useRef<(() => void) | null>(null);

  stateRef.current = { progress, step, total };

  useEffect(() => {
    redrawRef.current?.();
  }, [progress, step, total]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let cleanup = () => {};

    const boot = async () => {
      let THREE: typeof import("three");
      let buildScene: typeof import("@/lib/three/builders").buildScene;
      try {
        THREE = await import("three");
        ({ buildScene } = await import("@/lib/three/builders"));
      } catch {
        return;
      }
      if (disposed || !host.isConnected) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      } catch {
        return;
      }

      const canvas = renderer.domElement;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "hero" ? 1.75 : 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.display = "block";
      canvas.style.opacity = "0";
      canvas.style.transition = "opacity 520ms cubic-bezier(.22,1,.36,1)";
      host.appendChild(canvas);

      const built = buildScene(THREE, preset, stateRef.current);

      const fit = () => {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (width < 2 || height < 2) return false;
        renderer.setSize(width, height, false);
        built.camera.aspect = width / height;
        built.camera.updateProjectionMatrix();
        built.frame(width / height);
        return true;
      };

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      let staticFrame = false;
      let frame = 0;

      const draw = (now: number) => {
        const time = reduced.matches ? 0.6 : now / 1000;
        built.update(time, stateRef.current);
        renderer.render(built.scene, built.camera);
        if (!staticFrame) {
          staticFrame = true;
          canvas.style.opacity = "1";
        }
      };

      let visible = true;

      const tick = (now: number) => {
        frame = window.requestAnimationFrame(tick);
        if (!visible || reduced.matches) return;
        draw(now);
      };

      const onReducedChange = () => {
        staticFrame = false;
        canvas.style.opacity = "0";
        fit();
        draw(performance.now());
      };
      reduced.addEventListener("change", onReducedChange);

      const resizeObserver = new ResizeObserver(() => {
        if (fit() && (reduced.matches || !frame)) draw(performance.now());
      });
      resizeObserver.observe(host);

      const intersection = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible && (reduced.matches || !frame)) draw(performance.now());
        },
        { rootMargin: "120px" },
      );
      intersection.observe(host);

      const ready = fit();
      if (ready) {
        draw(performance.now());
        if (!reduced.matches) frame = window.requestAnimationFrame(tick);
      }

      redrawRef.current = () => {
        if (fit() && (reduced.matches || !visible)) draw(performance.now());
      };

      cleanup = () => {
        window.cancelAnimationFrame(frame);
        frame = 0;
        redrawRef.current = null;
        reduced.removeEventListener("change", onReducedChange);
        resizeObserver.disconnect();
        intersection.disconnect();
        built.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
    };

    void boot();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [preset, quality]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="scene-fallback absolute inset-0" />
      <div ref={hostRef} className="scene-canvas absolute inset-0" data-scene={preset} />
    </div>
  );
}
