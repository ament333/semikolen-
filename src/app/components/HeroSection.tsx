"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import styles from "./HeroSection.module.css";

// Register GSAP plugins
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  maxOpacity: number;
  life: number;
  decay: number;
}

interface LetterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  angle: number;
  spin: number;
}

export default function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const typographyInnerRef = useRef<HTMLDivElement>(null);
  
  const word1Ref = useRef<HTMLDivElement>(null);
  const word2Ref = useRef<HTMLDivElement>(null);
  const word3Ref = useRef<HTMLDivElement>(null);

  const [introFinished, setIntroFinished] = useState(false);
  const introFinishedRef = useRef(false);
  const startTimeRef = useRef(0);

  // Keep references for animation frame loops and mouse coordinates
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const themeRef = useRef<"light" | "dark">("light");

  // Arrays to hold active particles
  const dustParticlesRef = useRef<DustParticle[]>([]);
  const overlayParticlesRef = useRef<LetterParticle[]>([]);
  const noisePatternRef = useRef<CanvasPattern | null>(null);

  // Track if we already spawned scroll particles to avoid repeated triggering
  const scrollParticlesSpawnedRef = useRef<boolean>(false);
  const splitInstancesRef = useRef<SplitText[]>([]);

  // Track scroll trigger progress for canvas overlay rendering
  const scrollProgressRef = useRef<number>(0);

  // Set page to top and manual scroll restoration on mount
  useEffect(() => {
    startTimeRef.current = performance.now();
    if (typeof window !== "undefined") {
      window.history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
    }
  }, []);

  // Monitor theme changes via html attribute
  useEffect(() => {
    const checkTheme = () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      themeRef.current = isDark ? "dark" : "light";
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  // Set up background grain, dust, and canvas rendering
  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = bgCanvas.clientWidth;
    let height = bgCanvas.clientHeight;

    const resizeCanvas = () => {
      width = bgCanvas.clientWidth;
      height = bgCanvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      bgCanvas.width = width * dpr;
      bgCanvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Generate paper noise texture pattern
    const noiseCanvas = document.createElement("canvas");
    noiseCanvas.width = 128;
    noiseCanvas.height = 128;
    const noiseCtx = noiseCanvas.getContext("2d");
    if (noiseCtx) {
      const imgData = noiseCtx.createImageData(128, 128);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const value = Math.floor(Math.random() * 255);
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
        data[i + 3] = 12; // Very faint opacity for compositing (~4.7%)
      }
      noiseCtx.putImageData(imgData, 0, 0);
      noisePatternRef.current = ctx.createPattern(noiseCanvas, "repeat");
    }

    // Initialize dust particles
    const initDust = () => {
      const count = 60;
      const dust: DustParticle[] = [];
      for (let i = 0; i < count; i++) {
        dust.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.15,
          vy: (Math.random() - 0.5) * 0.15,
          size: Math.random() * 1.5 + 0.5,
          opacity: 0,
          maxOpacity: Math.random() * 0.15 + 0.05,
          life: Math.random() * 200 + 100,
          decay: 0.005 + Math.random() * 0.005,
        });
      }
      dustParticlesRef.current = dust;
    };
    initDust();

    let time = 0;

    const renderLoop = () => {
      if (document.hidden) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }

      time += 0.002;
      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current === "dark";

      // Apply soft radial lighting background drift
      const radialX = width / 2 + Math.sin(time * 2.5) * (width * 0.1);
      const radialY = height / 2 + Math.cos(time * 1.8) * (height * 0.1);
      const radialGrad = ctx.createRadialGradient(
        radialX,
        radialY,
        0,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.8
      );

      if (isDark) {
        radialGrad.addColorStop(0, "rgba(124, 167, 255, 0.3)");
        radialGrad.addColorStop(0.5, "rgba(10, 12, 22, 0.7)");
        radialGrad.addColorStop(1, "rgba(5, 5, 8, 0.9)");
      } else {
        radialGrad.addColorStop(0, "rgba(255, 248, 235, 0.25)"); // soft warm lighting spotlight
        radialGrad.addColorStop(0.5, "rgba(10, 12, 22, 0.35)");  // soft vignette
        radialGrad.addColorStop(1, "rgba(5, 5, 8, 0.75)");      // stronger edge shadow
      }

      ctx.fillStyle = radialGrad;
      ctx.fillRect(0, 0, width, height);

      // Render Noise Grain Pattern
      if (noisePatternRef.current) {
        ctx.fillStyle = noisePatternRef.current;
        ctx.fillRect(0, 0, width, height);
      }

      // Update and Draw Dust Particles (always light/warm sand color for dark bg)
      const dust = dustParticlesRef.current;
      const particleColor = "255, 248, 235";
      
      for (let i = 0; i < dust.length; i++) {
        const p = dust[i];

        // Brownian movement
        p.vx += (Math.random() - 0.5) * 0.02;
        p.vy += (Math.random() - 0.5) * 0.02;
        
        // Clamp speed
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (speed > 0.25) {
          p.vx = (p.vx / speed) * 0.25;
          p.vy = (p.vy / speed) * 0.25;
        }

        p.x += p.vx;
        p.y += p.vy;

        // Wrap around boundaries
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Fading lifecycle
        if (p.life > 0) {
          if (p.opacity < p.maxOpacity) {
            p.opacity += 0.005;
          }
          p.life -= p.decay;
        } else {
          p.opacity -= 0.005;
          if (p.opacity <= 0) {
            // Respawn
            p.x = Math.random() * width;
            p.y = Math.random() * height;
            p.vx = (Math.random() - 0.5) * 0.15;
            p.vy = (Math.random() - 0.5) * 0.15;
            p.opacity = 0;
            p.life = Math.random() * 200 + 100;
          }
        }

        ctx.fillStyle = `rgba(${particleColor}, ${Math.max(0, p.opacity)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animId);
    };
  }, []);

  // Set up overlay canvas for ambient & dissolution particles
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = canvas.clientWidth;
    let height = canvas.clientHeight;

    const resizeCanvas = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Spawn 60 tiny fragments floating in the center of the screen initially
    const initOverlayFragments = () => {
      const isDark = themeRef.current === "dark";
      const pColor = isDark ? "rgba(124, 167, 255, " : "rgba(245, 239, 230, ";
      
      const parts = overlayParticlesRef.current;
      parts.length = 0; // Clear
      
      for (let i = 0; i < 60; i++) {
        parts.push({
          x: width / 2 + (Math.random() - 0.5) * 160,
          y: height / 2 + (Math.random() - 0.5) * 160,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          size: Math.random() * 2.5 + 1.2,
          opacity: Math.random() * 0.5 + 0.2,
          color: `${pColor}${Math.random() * 0.4 + 0.25})`,
          life: Math.random() * 150 + 100,
          maxLife: 250,
          gravity: 0,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.02,
        });
      }
    };
    initOverlayFragments();

    // Spawning function for letter fragment particles
    const renderOverlayLoop = () => {
      if (document.hidden) {
        animId = requestAnimationFrame(renderOverlayLoop);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current === "dark";
      const baseColor = isDark ? "rgba(124, 167, 255, " : "rgba(245, 239, 230, ";

      const particles = overlayParticlesRef.current;

      // Gravity / attraction force towards the center/top where word rows assemble
      // Runs during the gather/idle phases (the first 1.4 seconds)
      const elapsed = performance.now() - startTimeRef.current;
      if (elapsed < 1400) {
        const targetX = width / 2;
        const targetY = height / 2;
        
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = targetX - p.x;
          const dy = targetY - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 15) {
            p.vx += (dx / dist) * 0.06;
            p.vy += (dy / dist) * 0.06;
            
            // Limit velocity
            const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
            if (speed > 1.2) {
              p.vx = (p.vx / speed) * 1.2;
              p.vy = (p.vy / speed) * 1.2;
            }
          }
        }
      }

      // Draw and update active overlay particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        p.life -= 1;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const opacity = Math.min(p.life / 30, p.opacity);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color || `${baseColor}${opacity})`;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // If intro is not finished and scroll is 0, let's keep generating tiny random ambient sparks near the text
      if (!introFinished && particles.length < 30 && Math.random() < 0.15) {
        // Spawn small ambient sparks near the center of the screen
        particles.push({
          x: width / 2 + (Math.random() - 0.5) * 300,
          y: height / 2 + (Math.random() - 0.5) * 100,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4 - 0.1,
          size: Math.random() * 2 + 1,
          opacity: Math.random() * 0.4 + 0.2,
          color: isDark ? `rgba(124, 167, 255, ${Math.random() * 0.4 + 0.1})` : `rgba(245, 239, 230, ${Math.random() * 0.3 + 0.1})`,
          life: Math.random() * 60 + 30,
          maxLife: 100,
          gravity: 0.002,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.02,
        });
      }

      animId = requestAnimationFrame(renderOverlayLoop);
    };

    renderOverlayLoop();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animId);
    };
  }, [introFinished]);

  // Main intro animation timeline and mouse interaction setup
  useEffect(() => {
    const w1 = word1Ref.current;
    const w2 = word2Ref.current;
    const w3 = word3Ref.current;
    if (!w1 || !w2 || !w3) return;

    // Split text into lines/chars using GSAP SplitText
    const split1 = new SplitText(w1, { type: "chars", charsClass: styles.charSpan });
    const split2 = new SplitText(w2, { type: "chars", charsClass: styles.charSpan });
    const split3 = new SplitText(w3, { type: "chars", charsClass: styles.charSpan });

    splitInstancesRef.current = [split1, split2, split3];

    // Hide characters initially
    gsap.set([split1.chars, split2.chars, split3.chars], { opacity: 0 });

    const timeline = gsap.timeline({
      onComplete: () => {
        setIntroFinished(true);
        introFinishedRef.current = true;
        // Fade in scroll prompt
        const prompt = document.getElementById("hero-scroll-prompt");
        if (prompt) {
          gsap.to(prompt, { opacity: 0.8, duration: 1.0, ease: "power2.out" });
        }
      },
    });

    // Helper to run particle dust sweep along character columns when they spawn
    const spawnScatterParticles = (chars: HTMLElement[]) => {
      const overlay = overlayCanvasRef.current;
      if (!overlay) return;
      const rect = overlay.getBoundingClientRect();
      const isDark = themeRef.current === "dark";
      const particleColor = isDark ? "rgba(124, 167, 255, " : "rgba(245, 239, 230, ";

      chars.forEach((char) => {
        const r = char.getBoundingClientRect();
        const cx = r.left + r.width / 2 - rect.left;
        const cy = r.top + r.height / 2 - rect.top;

        // Spawn 4-7 little particles from the letter's coordinates
        const spawnCount = Math.floor(Math.random() * 4) + 4;
        for (let i = 0; i < spawnCount; i++) {
          overlayParticlesRef.current.push({
            x: cx + (Math.random() - 0.5) * 10,
            y: cy + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 1.8,
            vy: Math.random() * 1.5 + 1.0, // fall down
            size: Math.random() * 3 + 1,
            opacity: Math.random() * 0.7 + 0.3,
            color: `${particleColor}${Math.random() * 0.5 + 0.35})`,
            life: Math.random() * 50 + 20,
            maxLife: 70,
            gravity: 0.06,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.1,
          });
        }
      });
    };

    // 0. Idle duration (0.5s) - fragments floating in the center
    timeline.to({}, { duration: 0.5 });

    // 1. Fragment gather phase (0.6s) - canvas attraction logic handles visual centering
    timeline.to({}, { duration: 0.6 });

    // 2. Word 1: INNOVATIVE - Shatter reveal (0.6s) -> Heal (0.8s) -> Hold (0.3s)
    timeline.add(() => {
      spawnScatterParticles(split1.chars as HTMLElement[]);
    });

    timeline.fromTo(
      split1.chars,
      {
        x: () => gsap.utils.random(-15, 15),
        y: () => gsap.utils.random(-15, 15),
        rotationZ: () => gsap.utils.random(-18, 18),
        opacity: 0.7,
      },
      {
        x: () => gsap.utils.random(-8, 8),
        y: () => gsap.utils.random(-8, 8),
        rotationZ: () => gsap.utils.random(-10, 10),
        opacity: 0.8,
        duration: 0.6,
        stagger: 0.02,
        ease: "power2.out",
      }
    );

    // Heal to final clean state
    timeline.to(split1.chars, {
      x: 0,
      y: 0,
      rotationZ: 0,
      opacity: 1,
      duration: 0.8,
      ease: "power3.out",
    });

    timeline.to({}, { duration: 0.3 }); // hold pause

    // 3. Word 2: COLLABORATIVE - Shatter reveal (0.6s) -> Heal (0.8s) -> Hold (0.3s)
    timeline.add(() => {
      spawnScatterParticles(split2.chars as HTMLElement[]);
    });

    timeline.fromTo(
      split2.chars,
      {
        x: () => gsap.utils.random(-15, 15),
        y: () => gsap.utils.random(-15, 15),
        rotationZ: () => gsap.utils.random(-18, 18),
        opacity: 0.7,
      },
      {
        x: () => gsap.utils.random(-8, 8),
        y: () => gsap.utils.random(-8, 8),
        rotationZ: () => gsap.utils.random(-10, 10),
        opacity: 0.8,
        duration: 0.6,
        stagger: 0.015,
        ease: "power2.out",
      }
    );

    // Heal to final clean state
    timeline.to(split2.chars, {
      x: 0,
      y: 0,
      rotationZ: 0,
      opacity: 1,
      duration: 0.8,
      ease: "power3.out",
    });

    timeline.to({}, { duration: 0.3 }); // hold pause

    // 4. Word 3: SEMIKOLEN - Strong Shatter reveal (0.7s) -> Heal & Pulse (1.0s)
    timeline.add(() => {
      spawnScatterParticles(split3.chars as HTMLElement[]);
    });

    timeline.fromTo(
      split3.chars,
      {
        x: () => gsap.utils.random(-25, 25),
        y: () => gsap.utils.random(-25, 25),
        rotationZ: () => gsap.utils.random(-25, 25),
        opacity: 0.7,
      },
      {
        x: () => gsap.utils.random(-12, 12),
        y: () => gsap.utils.random(-12, 12),
        rotationZ: () => gsap.utils.random(-15, 15),
        opacity: 0.85,
        duration: 0.7,
        stagger: 0.03,
        ease: "power2.out",
      }
    );

    // Heal to final clean state
    timeline.to(split3.chars, {
      x: 0,
      y: 0,
      rotationZ: 0,
      opacity: 1,
      duration: 1.0,
      ease: "back.out(1.5)",
    });

    // Scale Pulse on Semikolen
    timeline.to(
      w3,
      {
        scale: 1.03,
        duration: 0.3,
        ease: "power2.out",
      },
      "-=0.2"
    );

    timeline.to(w3, {
      scale: 1.0,
      duration: 0.4,
      ease: "power2.inOut",
    });

    // 5. Register ScrollTrigger for scroll-driven dissolution
    ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
        const progress = self.progress;

        // Skip intro immediately if scrolled down
        if (!introFinishedRef.current) {
          if (progress > 0.05) {
            introFinishedRef.current = true;
            setIntroFinished(true);
            timeline.seek(timeline.duration());
          } else {
            return;
          }
        }

        if (progress > 0.02) {
          const prompt = document.getElementById("hero-scroll-prompt");
          if (prompt) {
            gsap.set(prompt, { opacity: Math.max(0, 1 - progress * 4) });
          }
        }

        // Apply scroll transforms: characters scatter in 3D
        // Segment 1 (0.00–0.15): Typography holds steady
        // Segment 2 (0.15–0.40): Shattering, jitter
        // Segment 3 (0.40–1.00): Complete dissolution + drift away
        
        const allChars = [...split1.chars, ...split2.chars, ...split3.chars] as HTMLElement[];

        allChars.forEach((char, index) => {
          if (progress < 0.1) {
            gsap.set(char, { x: 0, y: 0, rotationZ: 0, rotationX: 0, rotationY: 0, opacity: 1, scale: 1 });
            return;
          }

          // Generate seed-based pseudorandom values per letter
          const seedX = Math.sin(index * 12.3) * 150;
          const seedY = Math.cos(index * 8.7) * 400 + 400; // mostly falling down
          const seedRot = Math.sin(index * 4.9) * 45;
          const seedScale = 0.4 + Math.abs(Math.sin(index * 9.2)) * 0.4; // shrink

          let currentX = 0;
          let currentY = 0;
          let currentRot = 0;
          let currentOpacity = 1;
          let currentScale = 1;

          if (progress >= 0.1 && progress < 0.35) {
            // Linear interpolate between 0 and 15% of the full scatter values
            const subT = (progress - 0.1) / 0.25;
            currentX = seedX * 0.15 * subT + (Math.random() - 0.5) * 2;
            currentY = (seedY - 400) * 0.2 * subT + (Math.random() - 0.5) * 2;
            currentRot = seedRot * 0.2 * subT;
            currentOpacity = 1.0 - 0.2 * subT;
          } else if (progress >= 0.35) {
            // Full scattering
            const subT = (progress - 0.35) / 0.65;
            currentX = seedX * 0.15 + (seedX * 0.85) * subT;
            currentY = (seedY - 400) * 0.2 + (seedY * 0.8) * subT;
            currentRot = seedRot * 0.2 + (seedRot * 0.8) * subT;
            currentOpacity = Math.max(0, 0.8 - subT * 0.8);
            currentScale = 1.0 - (1.0 - seedScale) * subT;

            // Trigger canvas particles at the point of collapse
            if (progress > 0.45 && !scrollParticlesSpawnedRef.current) {
              scrollParticlesSpawnedRef.current = true;
              
              const overlay = overlayCanvasRef.current;
              if (overlay) {
                const overlayRect = overlay.getBoundingClientRect();
                const isDark = themeRef.current === "dark";
                const pColor = isDark ? "rgba(124, 167, 255, " : "rgba(245, 239, 230, ";

                allChars.forEach((c) => {
                  const r = c.getBoundingClientRect();
                  const cx = r.left + r.width / 2 - overlayRect.left;
                  const cy = r.top + r.height / 2 - overlayRect.top;

                  for (let i = 0; i < 4; i++) {
                    overlayParticlesRef.current.push({
                      x: cx,
                      y: cy,
                      vx: (Math.random() - 0.5) * 2.0,
                      vy: Math.random() * 2.0 + 1.0,
                      size: Math.random() * 4 + 1.5,
                      opacity: Math.random() * 0.8 + 0.2,
                      color: `${pColor}${Math.random() * 0.6 + 0.2})`,
                      life: Math.random() * 80 + 40,
                      maxLife: 120,
                      gravity: 0.08,
                      angle: Math.random() * Math.PI * 2,
                      spin: (Math.random() - 0.5) * 0.05,
                    });
                  }
                });
              }
            }
          }

          gsap.set(char, {
            x: currentX,
            y: currentY,
            rotationZ: currentRot,
            opacity: currentOpacity,
            scale: currentScale,
          });
        });

        // Reset the trigger flag when scrolled back up
        if (progress < 0.3) {
          scrollParticlesSpawnedRef.current = false;
        }
      },
    });

    return () => {
      timeline.kill();
      split1.revert();
      split2.revert();
      split3.revert();
    };
  }, []);

  // Post-intro Mouse tracking and light sweep logic
  useEffect(() => {
    const container = containerRef.current;
    const inner = typographyInnerRef.current;
    if (!container || !inner) return;

    // Smooth transition quickTo setters for 3D Typography tilt
    const tiltXTo = gsap.quickTo(inner, "rotationX", { duration: 0.6, ease: "power2.out" });
    const tiltYTo = gsap.quickTo(inner, "rotationY", { duration: 0.6, ease: "power2.out" });
    
    // Smooth shadows offset quickTo
    const lines = [word1Ref.current, word2Ref.current, word3Ref.current];

    const handleMouseMove = (e: MouseEvent) => {
      // Only tilt after the intro is finished and we haven't scrolled deep
      if (!introFinished || scrollProgressRef.current > 0.15) return;

      const rect = container.getBoundingClientRect();
      const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1 to 1
      const normY = ((e.clientY - rect.top) / rect.height) * 2 - 1; // -1 to 1

      // 3 degrees maximum rotation
      const maxTilt = 3;
      const targetRotationY = normX * maxTilt;
      const targetRotationX = -normY * maxTilt;

      tiltXTo(targetRotationX);
      tiltYTo(targetRotationY);

      // Adjust text shadows based on tilt
      const textShadowVal = `${-normX * 4}px ${-normY * 4}px 10px rgba(0, 0, 0, ${themeRef.current === "dark" ? "0.45" : "0.08"})`;
      lines.forEach((line) => {
        if (line) {
          line.style.textShadow = textShadowVal;
        }
      });

      // Shift light sweep custom property slightly based on mouse
      const sweepXPercent = 50 + normX * 25;
      document.documentElement.style.setProperty("--sweep-x", `${sweepXPercent}%`);
    };

    const handleMouseLeave = () => {
      if (!introFinished) return;
      tiltXTo(0);
      tiltYTo(0);
      
      lines.forEach((line) => {
        if (line) {
          line.style.textShadow = `0px 2px 5px rgba(0, 0, 0, ${themeRef.current === "dark" ? "0.3" : "0.04"})`;
        }
      });
      document.documentElement.style.setProperty("--sweep-x", "50%");
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [introFinished]);

  // Brushed metal light sweep effect loop
  useEffect(() => {
    if (!introFinished) return;

    let sweepFrame: number;
    let sweepProgress = 0;

    const tickSweep = () => {
      if (document.hidden || scrollProgressRef.current > 0.15) {
        sweepFrame = requestAnimationFrame(tickSweep);
        return;
      }

      // Sweep coordinates loops from -50% to 150% over ~8s
      sweepProgress += 0.25; // Speed factor
      if (sweepProgress > 200) {
        sweepProgress = -100;
      }

      // Calculate position
      const sweepVal = sweepProgress;
      document.documentElement.style.setProperty("--sweep-pos", `${sweepVal}%`);

      sweepFrame = requestAnimationFrame(tickSweep);
    };

    tickSweep();

    return () => {
      cancelAnimationFrame(sweepFrame);
    };
  }, [introFinished]);

  return (
    <section ref={containerRef} className={styles.heroContainer} id="hero-section">
      {/* Background grain and ambient drifting light */}
      <canvas ref={bgCanvasRef} className={styles.backgroundCanvas} />

      {/* 3D Typography Layer */}
      <div className={styles.typographyContainer}>
        <div ref={typographyInnerRef} className={styles.typographyInner}>
          <div ref={word1Ref} className={styles.wordLine}>
            Innovative
          </div>
          <div ref={word2Ref} className={styles.wordLine}>
            Collaborative
          </div>
          <div ref={word3Ref} className={styles.wordLine}>
            Semikolen
          </div>
        </div>
      </div>

      {/* Particle Overlay Canvas */}
      <canvas ref={overlayCanvasRef} className={styles.particleCanvas} />

      {/* Scroll indicator prompt */}
      <div id="hero-scroll-prompt" className={styles.scrollPrompt}>
        <span>SCROLL TO ENTER INDEX</span>
        <div className={styles.scrollLine} />
      </div>

      <style jsx global>{`
        /* Dynamic matte brushed-metal sweep style */
        .${styles.wordLine} {
          position: relative;
        }
        
        .${styles.wordLine}::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          mix-blend-mode: soft-light;
          background: linear-gradient(
            90deg,
            transparent 0%,
            transparent var(--sweep-pos, -50%),
            rgba(255, 255, 255, 0.45) calc(var(--sweep-pos, -50%) + 10%),
            rgba(255, 255, 255, 0.75) calc(var(--sweep-pos, -50%) + 15%),
            rgba(255, 255, 255, 0.45) calc(var(--sweep-pos, -50%) + 20%),
            transparent calc(var(--sweep-pos, -50%) + 30%),
            transparent 100%
          );
          z-index: 10;
        }

        html[data-theme="dark"] .${styles.wordLine}::after {
          mix-blend-mode: overlay;
          background: linear-gradient(
            90deg,
            transparent 0%,
            transparent var(--sweep-pos, -50%),
            rgba(255, 255, 255, 0.3) calc(var(--sweep-pos, -50%) + 10%),
            rgba(255, 255, 255, 0.55) calc(var(--sweep-pos, -50%) + 15%),
            rgba(255, 255, 255, 0.3) calc(var(--sweep-pos, -50%) + 20%),
            transparent calc(var(--sweep-pos, -50%) + 30%),
            transparent 100%
          );
        }
      `}</style>
    </section>
  );
}
