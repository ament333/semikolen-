"use client";

import React, { useEffect, useRef } from "react";

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

interface OrbState {
  color: ColorRGB;
  x: number; // percentage
  y: number; // percentage
  size: number; // vw
}

interface BackgroundKeyframe {
  scroll: number;
  baseBg: ColorRGB;
  orb1: OrbState;
  orb2: OrbState;
  orb3: OrbState;
}

const darkKeyframes: BackgroundKeyframe[] = [
  {
    scroll: 0.0, // Semicolon
    baseBg: { r: 6, g: 7, b: 11 },
    orb1: { color: { r: 21, g: 34, b: 56 }, x: 20, y: 20, size: 40 },
    orb2: { color: { r: 14, g: 24, b: 36 }, x: 80, y: 70, size: 50 },
    orb3: { color: { r: 27, g: 42, b: 74 }, x: 50, y: 50, size: 30 },
  },
  {
    scroll: 0.18, // City
    baseBg: { r: 8, g: 11, b: 20 },
    orb1: { color: { r: 10, g: 34, b: 64 }, x: 15, y: 60, size: 45 },
    orb2: { color: { r: 13, g: 27, b: 42 }, x: 75, y: 30, size: 40 },
    orb3: { color: { r: 15, g: 53, b: 74 }, x: 40, y: 80, size: 35 },
  },
  {
    scroll: 0.31, // Neural
    baseBg: { r: 10, g: 8, b: 18 },
    orb1: { color: { r: 33, g: 10, b: 61 }, x: 70, y: 20, size: 50 },
    orb2: { color: { r: 21, g: 8, b: 38 }, x: 20, y: 80, size: 40 },
    orb3: { color: { r: 43, g: 20, b: 77 }, x: 80, y: 60, size: 30 },
  },
  {
    scroll: 0.44, // Edu
    baseBg: { r: 13, g: 10, b: 8 },
    orb1: { color: { r: 61, g: 35, b: 20 }, x: 30, y: 30, size: 40 },
    orb2: { color: { r: 36, g: 21, b: 12 }, x: 80, y: 20, size: 45 },
    orb3: { color: { r: 48, g: 30, b: 18 }, x: 50, y: 70, size: 35 },
  },
  {
    scroll: 0.58, // Jenga
    baseBg: { r: 10, g: 9, b: 14 },
    orb1: { color: { r: 77, g: 32, b: 11 }, x: 80, y: 40, size: 45 },
    orb2: { color: { r: 12, g: 32, b: 59 }, x: 20, y: 30, size: 50 },
    orb3: { color: { r: 61, g: 28, b: 26 }, x: 40, y: 80, size: 30 },
  },
  {
    scroll: 0.72, // Projects
    baseBg: { r: 7, g: 7, b: 16 },
    orb1: { color: { r: 21, g: 18, b: 61 }, x: 20, y: 70, size: 55 },
    orb2: { color: { r: 42, g: 12, b: 64 }, x: 70, y: 30, size: 40 },
    orb3: { color: { r: 27, g: 18, b: 46 }, x: 60, y: 80, size: 35 },
  },
  {
    scroll: 0.85, // Celestial
    baseBg: { r: 11, g: 9, b: 16 },
    orb1: { color: { r: 42, g: 23, b: 61 }, x: 50, y: 20, size: 45 },
    orb2: { color: { r: 61, g: 40, b: 23 }, x: 80, y: 80, size: 40 },
    orb3: { color: { r: 27, g: 12, b: 46 }, x: 20, y: 50, size: 35 },
  },
  {
    scroll: 1.0, // Portal
    baseBg: { r: 5, g: 5, b: 11 },
    orb1: { color: { r: 21, g: 34, b: 77 }, x: 50, y: 50, size: 60 },
    orb2: { color: { r: 42, g: 7, b: 64 }, x: 50, y: 50, size: 45 },
    orb3: { color: { r: 12, g: 54, b: 77 }, x: 50, y: 50, size: 30 },
  },
];

const lightKeyframes: BackgroundKeyframe[] = [
  {
    scroll: 0.0, // Semicolon
    baseBg: { r: 250, g: 248, b: 245 },
    orb1: { color: { r: 220, g: 230, b: 247 }, x: 20, y: 20, size: 40 },
    orb2: { color: { r: 234, g: 226, b: 213 }, x: 80, y: 70, size: 50 },
    orb3: { color: { r: 227, g: 219, b: 205 }, x: 50, y: 50, size: 30 },
  },
  {
    scroll: 0.18, // City
    baseBg: { r: 251, g: 249, b: 246 },
    orb1: { color: { r: 209, g: 240, b: 255 }, x: 15, y: 60, size: 45 },
    orb2: { color: { r: 235, g: 227, b: 213 }, x: 75, y: 30, size: 40 },
    orb3: { color: { r: 224, g: 243, b: 248 }, x: 40, y: 80, size: 35 },
  },
  {
    scroll: 0.31, // Neural
    baseBg: { r: 248, g: 246, b: 242 },
    orb1: { color: { r: 235, g: 214, b: 255 }, x: 70, y: 20, size: 50 },
    orb2: { color: { r: 227, g: 223, b: 213 }, x: 20, y: 80, size: 40 },
    orb3: { color: { r: 237, g: 223, b: 255 }, x: 80, y: 60, size: 30 },
  },
  {
    scroll: 0.44, // Edu
    baseBg: { r: 251, g: 249, b: 246 },
    orb1: { color: { r: 247, g: 229, b: 210 }, x: 30, y: 30, size: 40 },
    orb2: { color: { r: 234, g: 225, b: 212 }, x: 80, y: 20, size: 45 },
    orb3: { color: { r: 235, g: 220, b: 198 }, x: 50, y: 70, size: 35 },
  },
  {
    scroll: 0.58, // Jenga
    baseBg: { r: 251, g: 249, b: 246 },
    orb1: { color: { r: 255, g: 220, b: 194 }, x: 80, y: 40, size: 45 },
    orb2: { color: { r: 219, g: 233, b: 255 }, x: 20, y: 30, size: 50 },
    orb3: { color: { r: 255, g: 214, b: 212 }, x: 40, y: 80, size: 30 },
  },
  {
    scroll: 0.72, // Projects
    baseBg: { r: 251, g: 249, b: 246 },
    orb1: { color: { r: 224, g: 216, b: 255 }, x: 20, y: 70, size: 55 },
    orb2: { color: { r: 255, g: 219, b: 242 }, x: 70, y: 30, size: 40 },
    orb3: { color: { r: 234, g: 228, b: 255 }, x: 60, y: 80, size: 35 },
  },
  {
    scroll: 0.85, // Celestial
    baseBg: { r: 251, g: 249, b: 246 },
    orb1: { color: { r: 255, g: 235, b: 212 }, x: 50, y: 20, size: 45 },
    orb2: { color: { r: 237, g: 217, b: 255 }, x: 80, y: 80, size: 40 },
    orb3: { color: { r: 255, g: 219, b: 224 }, x: 20, y: 50, size: 35 },
  },
  {
    scroll: 1.0, // Portal
    baseBg: { r: 248, g: 246, b: 242 },
    orb1: { color: { r: 212, g: 226, b: 255 }, x: 50, y: 50, size: 60 },
    orb2: { color: { r: 252, g: 212, b: 255 }, x: 50, y: 50, size: 45 },
    orb3: { color: { r: 214, g: 245, b: 255 }, x: 50, y: 50, size: 30 },
  },
];

function lerp(start: number, end: number, t: number) {
  return start + (end - start) * t;
}

function lerpColor(c1: ColorRGB, c2: ColorRGB, t: number): ColorRGB {
  return {
    r: Math.round(lerp(c1.r, c2.r, t)),
    g: Math.round(lerp(c1.g, c2.g, t)),
    b: Math.round(lerp(c1.b, c2.b, t)),
  };
}

interface CinematicScrollBackgroundProps {
  scrollRef: React.RefObject<number>;
  theme: "light" | "dark";
}

export default function CinematicScrollBackground({
  scrollRef,
  theme,
}: CinematicScrollBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const orb1Ref = useRef<HTMLDivElement>(null);
  const orb2Ref = useRef<HTMLDivElement>(null);
  const orb3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let animId: number;

    const updateBackground = () => {
      const scrollVal = scrollRef.current ?? 0;
      const keyframes = theme === "dark" ? darkKeyframes : lightKeyframes;

      // Find the range keyframes
      let lower = keyframes[0];
      let upper = keyframes[keyframes.length - 1];

      for (let i = 0; i < keyframes.length - 1; i++) {
        if (scrollVal >= keyframes[i].scroll && scrollVal <= keyframes[i + 1].scroll) {
          lower = keyframes[i];
          upper = keyframes[i + 1];
          break;
        }
      }

      const range = upper.scroll - lower.scroll;
      const t = range === 0 ? 0 : (scrollVal - lower.scroll) / range;

      // Interpolate values
      const currentBg = lerpColor(lower.baseBg, upper.baseBg, t);
      
      const orb1Color = lerpColor(lower.orb1.color, upper.orb1.color, t);
      const orb1X = lerp(lower.orb1.x, upper.orb1.x, t);
      const orb1Y = lerp(lower.orb1.y, upper.orb1.y, t);
      const orb1Size = lerp(lower.orb1.size, upper.orb1.size, t);

      const orb2Color = lerpColor(lower.orb2.color, upper.orb2.color, t);
      const orb2X = lerp(lower.orb2.x, upper.orb2.x, t);
      const orb2Y = lerp(lower.orb2.y, upper.orb2.y, t);
      const orb2Size = lerp(lower.orb2.size, upper.orb2.size, t);

      const orb3Color = lerpColor(lower.orb3.color, upper.orb3.color, t);
      const orb3X = lerp(lower.orb3.x, upper.orb3.x, t);
      const orb3Y = lerp(lower.orb3.y, upper.orb3.y, t);
      const orb3Size = lerp(lower.orb3.size, upper.orb3.size, t);

      // Micro-animations: Slow subtle breathing orbit offsets
      const time = performance.now() * 0.0006;
      
      // Orb 1 subtle drift
      const o1DriftX = Math.sin(time * 0.7) * 4;
      const o1DriftY = Math.cos(time * 0.5) * 4;
      
      // Orb 2 subtle drift
      const o2DriftX = Math.cos(time * 0.6) * 3;
      const o2DriftY = Math.sin(time * 0.8) * 3;

      // Orb 3 subtle drift
      const o3DriftX = Math.sin(time * 0.4) * 5;
      const o3DriftY = Math.cos(time * 0.7) * 5;

      // Apply style updates directly to elements to avoid React state/rendering overhead
      if (containerRef.current) {
        containerRef.current.style.backgroundColor = `rgb(${currentBg.r}, ${currentBg.g}, ${currentBg.b})`;
      }

      if (orb1Ref.current) {
        orb1Ref.current.style.backgroundColor = `rgb(${orb1Color.r}, ${orb1Color.g}, ${orb1Color.b})`;
        orb1Ref.current.style.left = `${orb1X + o1DriftX}%`;
        orb1Ref.current.style.top = `${orb1Y + o1DriftY}%`;
        orb1Ref.current.style.width = `${orb1Size}vw`;
        orb1Ref.current.style.height = `${orb1Size}vw`;
      }

      if (orb2Ref.current) {
        orb2Ref.current.style.backgroundColor = `rgb(${orb2Color.r}, ${orb2Color.g}, ${orb2Color.b})`;
        orb2Ref.current.style.left = `${orb2X + o2DriftX}%`;
        orb2Ref.current.style.top = `${orb2Y + o2DriftY}%`;
        orb2Ref.current.style.width = `${orb2Size}vw`;
        orb2Ref.current.style.height = `${orb2Size}vw`;
      }

      if (orb3Ref.current) {
        orb3Ref.current.style.backgroundColor = `rgb(${orb3Color.r}, ${orb3Color.g}, ${orb3Color.b})`;
        orb3Ref.current.style.left = `${orb3X + o3DriftX}%`;
        orb3Ref.current.style.top = `${orb3Y + o3DriftY}%`;
        orb3Ref.current.style.width = `${orb3Size}vw`;
        orb3Ref.current.style.height = `${orb3Size}vw`;
      }

      animId = requestAnimationFrame(updateBackground);
    };

    animId = requestAnimationFrame(updateBackground);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [theme, scrollRef]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
        transition: "background-color 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Orb 1 */}
      <div
        ref={orb1Ref}
        style={{
          position: "absolute",
          borderRadius: "50%",
          filter: "blur(130px)",
          opacity: theme === "dark" ? 0.32 : 0.45,
          transform: "translate(-50%, -50%)",
          transition: "background-color 0.8s ease, width 0.8s ease, height 0.8s ease",
          willChange: "left, top, width, height",
        }}
      />
      {/* Orb 2 */}
      <div
        ref={orb2Ref}
        style={{
          position: "absolute",
          borderRadius: "50%",
          filter: "blur(140px)",
          opacity: theme === "dark" ? 0.28 : 0.42,
          transform: "translate(-50%, -50%)",
          transition: "background-color 0.8s ease, width 0.8s ease, height 0.8s ease",
          willChange: "left, top, width, height",
        }}
      />
      {/* Orb 3 */}
      <div
        ref={orb3Ref}
        style={{
          position: "absolute",
          borderRadius: "50%",
          filter: "blur(120px)",
          opacity: theme === "dark" ? 0.25 : 0.38,
          transform: "translate(-50%, -50%)",
          transition: "background-color 0.8s ease, width 0.8s ease, height 0.8s ease",
          willChange: "left, top, width, height",
        }}
      />
    </div>
  );
}
