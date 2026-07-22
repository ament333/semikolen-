"use client";

import React from "react";
import styles from "../page.module.css";

type Theme = "light" | "dark";

interface SemikolenOverlayProps {
  theme: Theme;
  scrollProgress: number;
  scrollToProgress: (pct: number) => void;
}

const SCENES = [
  { name: "ABOUT", range: [0, 0.11] },
  { name: "ENGINEERING", range: [0.11, 0.22] },
  { name: "INTELLIGENCE", range: [0.22, 0.33] },
  { name: "EDUCATION", range: [0.33, 0.44] },
  { name: "REACTOR", range: [0.44, 0.55] },
  { name: "SHOWCASE", range: [0.55, 0.70] },
  { name: "PROJECTS", range: [0.70, 0.82] },
  { name: "SYNAPSE", range: [0.82, 0.91] },
  { name: "PORTAL", range: [0.91, 1.0] },
];

export default function SemikolenOverlay({
  theme,
  scrollProgress,
  scrollToProgress,
}: SemikolenOverlayProps) {
  // Find current scene index
  const currentSceneIdx = SCENES.findIndex(
    (s) => scrollProgress >= s.range[0] && scrollProgress <= s.range[1]
  );
  const activeScene = SCENES[currentSceneIdx === -1 ? 0 : currentSceneIdx];

  // Derive pseudo telemetry numbers based on scroll progress
  const coreLoad = Math.round(34 + Math.sin(scrollProgress * Math.PI * 8) * 12 + scrollProgress * 45);

  return (
    <div className={styles.uiOverlay}>
      {/* ─── HUD Top Bar ─── */}
      <header className={`${styles.headerBar} ${styles.interactive}`}>
        <div className={styles.logoGroup}>
          <div className={styles.logo}>SEMIKOLEN</div>
          <div className={styles.logoSub}>// CORE SYSTEM v4.81</div>
        </div>

        <div className={styles.hudHeaderControls}>
          <div className={styles.telemetryStat}>
            <span className={styles.statLabel}>CORE LOAD:</span>
            <span className={styles.statVal}>{coreLoad}%</span>
          </div>
        </div>
      </header>




    </div>
  );
}
