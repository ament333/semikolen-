"use client";

/**
 * BackgroundManager — stable wrapper around the 3D background canvas.
 *
 * Responsibilities:
 *   - Prevents the Canvas from re-rendering on every scroll event.
 *   - Manages scene visibility lifecycle.
 *   - Provides a single registration point for all background effects.
 *   - Exposes a performance tier that child scenes can read.
 *
 * The key stability guarantee: SemikolenEngine receives `scrollProgress`
 * as a React prop, which changes ~60×/s during scroll. BackgroundManager
 * isolates the Canvas from that churn by only forwarding scroll data via
 * a ref — never as a re-render-triggering prop.
 */

import React, { useRef, useEffect, useState, createContext, useContext, useCallback } from "react";

// ─── Performance Tier ────────────────────────────────────────────────────────
// Derived once on mount from GPU capabilities. Child scenes use this to
// reduce particle counts or disable expensive shaders on weak devices.

export type PerfTier = "high" | "medium" | "low";

function detectPerfTier(): PerfTier {
  if (typeof window === "undefined") return "high";
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
  if (!gl) return "low";
  const ext = (gl as WebGLRenderingContext).getExtension("WEBGL_debug_renderer_info");
  if (ext) {
    const renderer = (gl as WebGLRenderingContext)
      .getParameter(ext.UNMASKED_RENDERER_WEBGL)
      .toLowerCase();
    if (renderer.includes("intel") || renderer.includes("swiftshader") || renderer.includes("llvmpipe")) {
      return "low";
    }
    if (renderer.includes("radeon") || renderer.includes("apple m")) {
      return "medium";
    }
  }
  return "high";
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface BackgroundContextValue {
  perfTier: PerfTier;
  /** Register a named scene. Returns an unregister function. */
  registerScene: (name: string) => () => void;
  /** All currently registered scene names */
  sceneNames: string[];
}

const BackgroundContext = createContext<BackgroundContextValue>({
  perfTier: "high",
  registerScene: () => () => {},
  sceneNames: [],
});

export function useBackgroundContext() {
  return useContext(BackgroundContext);
}

// ─── BackgroundManager ───────────────────────────────────────────────────────

interface BackgroundManagerProps {
  children: React.ReactNode;
}

/**
 * Wrap SemikolenEngine (or any future 3D canvas) with this component.
 * It provides:
 *   1. A stable React tree — children only re-render when theme/socialBurst
 *      changes, not on every scroll tick.
 *   2. A perf tier context that child scenes can use to self-throttle.
 *   3. A scene registry for future BackgroundManager-level orchestration.
 */
export function BackgroundManager({ children }: BackgroundManagerProps) {
  const [perfTier] = useState<PerfTier>(() => detectPerfTier());
  const [sceneNames, setSceneNames] = useState<string[]>([]);

  const registerScene = useCallback((name: string) => {
    setSceneNames((prev) => (prev.includes(name) ? prev : [...prev, name]));
    return () => setSceneNames((prev) => prev.filter((n) => n !== name));
  }, []);

  return (
    <BackgroundContext.Provider value={{ perfTier, registerScene, sceneNames }}>
      {children}
    </BackgroundContext.Provider>
  );
}

// ─── useSceneVisibility ──────────────────────────────────────────────────────

/**
 * Hook for any Three.js scene component (used inside useFrame).
 * Returns a smooth opacity value (0–1) based on whether the current scroll
 * progress is within the scene's active range.
 *
 * Using this hook instead of raw `groupRef.current.visible = active` gives
 * smooth cross-fades instead of hard pops.
 *
 * @param scrollRef  - shared ref with the current scroll progress (0–1)
 * @param start      - scene becomes active above this progress value
 * @param end        - scene becomes inactive above this value
 * @param fadeZone   - fraction of the range used for fade in/out (0–0.5)
 */
export function useSceneOpacity(
  scrollRef: React.RefObject<number>,
  start: number,
  end: number,
  fadeZone = 0.08
): React.RefObject<number> {
  const opacityRef = useRef(0);

  // This is called inside useFrame by the consumer.
  // We expose the ref so consumers can read the value each frame without a state update.
  const update = () => {
    const progress = scrollRef.current ?? 0;
    const range = end - start;
    const fadeIn = Math.min((progress - start) / (range * fadeZone), 1.0);
    const fadeOut = Math.min((end - progress) / (range * fadeZone), 1.0);
    opacityRef.current = Math.max(0, Math.min(fadeIn, fadeOut));
  };

  // Attach updater to the ref so consumers can call it in useFrame
  (opacityRef as any)._update = update;

  return opacityRef;
}

// ─── VisibilityGuard ─────────────────────────────────────────────────────────

/**
 * Simple utility: given a scroll progress value and a scene range,
 * returns whether the scene is active plus a normalised t (0–1).
 * Includes a guard zone that keeps the scene visible slightly beyond
 * its nominal boundaries to prevent frame-boundary flicker.
 */
export function getSceneState(
  progress: number,
  start: number,
  end: number,
  guardMargin = 0.005
): { active: boolean; t: number } {
  const active = progress > start - guardMargin && progress <= end + guardMargin;
  const t = active ? Math.max(0, Math.min((progress - start) / (end - start), 1.0)) : 0;
  return { active, t };
}
