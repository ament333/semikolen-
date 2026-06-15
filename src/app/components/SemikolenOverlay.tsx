"use client";

import React from "react";
import styles from "../page.module.css";

type Theme = "light" | "dark";

interface SemikolenOverlayProps {
  theme: Theme;
  setTheme: (t: Theme) => void;
  scrollProgress: number;
  scrollToProgress: (pct: number) => void;
}

const SCENES = [
  { name: "ABOUT", range: [0, 0.12] },
  { name: "ENGINEERING", range: [0.12, 0.25] },
  { name: "INTELLIGENCE", range: [0.25, 0.38] },
  { name: "EDUCATION", range: [0.38, 0.50] },
  { name: "REACTOR", range: [0.50, 0.65] },
  { name: "PROJECTS", range: [0.65, 0.80] },
  { name: "SYNAPSE", range: [0.80, 0.90] },
  { name: "PORTAL", range: [0.90, 1.0] },
];

export default function SemikolenOverlay({
  theme,
  setTheme,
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
          <button
            className={styles.themeToggle}
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle visual theme"
          >
            {theme === "light" ? "◐ LIGHT_MD" : "◑ DARK_MD"}
          </button>
        </div>
      </header>

      {/* ─── HUD Left: Dimension Navigation Grid ─── */}
      <nav className={`${styles.hudLeftNav} ${styles.interactive}`}>
        <div className={styles.hudNavTitle}>DIMENSIONAL INDEX</div>
        <div className={styles.hudNavList}>
          {SCENES.map((scene, idx) => {
            const isActive = currentSceneIdx === idx;
            const midProgress = (scene.range[0] + scene.range[1]) / 2;
            return (
              <button
                key={scene.name}
                className={`${styles.hudNavItem} ${isActive ? styles.hudNavItemActive : ""}`}
                onClick={() => scrollToProgress(midProgress)}
              >
                <span className={styles.hudNavItemIndex}>0{idx + 1}</span>
                <span className={styles.hudNavItemName}>{scene.name}</span>
                {isActive && <span className={styles.hudNavItemCursor}>■</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ─── HUD Footer Details ─── */}
      <footer className={styles.footerBar}>
        <div className={styles.scrollPrompt}>
          <span>ALTITUDE ANOMALY // INBOUND SCENE: {activeScene.name}</span>
          <div className={styles.scrollLine} />
        </div>
        <div className={styles.techCredits}>
          <span>LATENCY: 14MS // GL_STAGE: CONVERGED</span>
          <br />
          <span>© SEMIKOLEN EST. 2013</span>
        </div>
      </footer>
    </div>
  );
}
