"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./AboutHorizontalSection.module.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function AboutHorizontalSection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Panel Local Canvases
  const canvas1Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas2Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas3Ref = useRef<HTMLCanvasElement | null>(null);

  // Image references for GSAP entering scale
  const img1Ref = useRef<HTMLImageElement | null>(null);
  const img2Ref = useRef<HTMLImageElement | null>(null);
  const img3Ref = useRef<HTMLImageElement | null>(null);

  // Image wrapper references for 3D mouse tilt
  const img1ContainerRef = useRef<HTMLDivElement | null>(null);
  const img2ContainerRef = useRef<HTMLDivElement | null>(null);
  const img3ContainerRef = useRef<HTMLDivElement | null>(null);

  // Masked Text line references
  const textIntroLines = useRef<HTMLSpanElement[]>([]);
  const text1Lines = useRef<HTMLSpanElement[]>([]);
  const text2Lines = useRef<HTMLSpanElement[]>([]);
  const text3Lines = useRef<HTMLSpanElement[]>([]);

  // Mouse coords per panel for tilt interaction
  const mouse1 = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const mouse2 = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const mouse3 = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  // Tracking current active panel/progress to disable offscreen loops
  const scrollProgRef = useRef(0);

  // 1. Setup GSAP ScrollTrigger Pinned Horizontal Scroll Timeline
  useEffect(() => {
    if (!containerRef.current || !trackRef.current) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * 3.5}`, // 350vh scroll duration
          scrub: 1.2,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            scrollProgRef.current = self.progress;
          },
        },
      });

      // Translate track horizontally (takes exactly 1.0 duration)
      tl.to(
        trackRef.current,
        {
          x: () => -(trackRef.current!.scrollWidth - window.innerWidth),
          ease: "none",
          duration: 1.0,
        },
        0
      );

      // Intro text slides away (starts at 0.0, takes 0.25 duration)
      tl.to(
        `.${styles.introContent}`,
        {
          x: -120,
          opacity: 0.3,
          ease: "none",
          duration: 0.25,
        },
        0
      );

      // Panel 1: SEMIKOLEN.IO Reveal (starts at 0.15, fully revealed at 0.33)
      tl.fromTo(
        img1Ref.current,
        { scale: 1.15 },
        { scale: 1.0, ease: "none", duration: 0.18 },
        0.15
      );
      tl.fromTo(
        text1Lines.current,
        { yPercent: 100 },
        { yPercent: 0, stagger: 0.05, ease: "power2.out", duration: 0.15 },
        0.18
      );

      // Panel 2: SEMIKOLEN.AI Reveal (starts at 0.48, fully revealed at 0.66)
      tl.fromTo(
        img2Ref.current,
        { scale: 1.15 },
        { scale: 1.0, ease: "none", duration: 0.18 },
        0.48
      );
      tl.fromTo(
        text2Lines.current,
        { yPercent: 100 },
        { yPercent: 0, stagger: 0.05, ease: "power2.out", duration: 0.15 },
        0.51
      );

      // Panel 3: SEMIKOLEN.ORG Reveal (starts at 0.80, fully revealed at 0.98)
      tl.fromTo(
        img3Ref.current,
        { scale: 1.15 },
        { scale: 1.0, ease: "none", duration: 0.18 },
        0.80
      );
      tl.fromTo(
        text3Lines.current,
        { yPercent: 100 },
        { yPercent: 0, stagger: 0.05, ease: "power2.out", duration: 0.15 },
        0.83
      );
    });

    return () => ctx.revert();
  }, []);

  // 2. Global Background Canvas Loop (スポットライト, Paper noise, Dust Particles)
  useEffect(() => {
    if (!bgCanvasRef.current) return;
    const canvas = bgCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Generate static paper grain noise once into an offscreen canvas
    const noiseCanvas = document.createElement("canvas");
    noiseCanvas.width = 128;
    noiseCanvas.height = 128;
    const noiseCtx = noiseCanvas.getContext("2d");
    if (noiseCtx) {
      const imgData = noiseCtx.createImageData(128, 128);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const val = Math.floor(Math.random() * 12); // subtle noise depth
        data[i] = val;     // R
        data[i + 1] = val; // G
        data[i + 2] = val; // B
        data[i + 3] = 16;  // low opacity A
      }
      noiseCtx.putImageData(imgData, 0, 0);
    }

    // Set up floating dust particles
    const dustCount = 45;
    const dustParticles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
      baseAlpha: number;
    }> = [];

    for (let i = 0; i < dustCount; i++) {
      dustParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: 0.5 + Math.random() * 1.2,
        alpha: 0,
        baseAlpha: 0.15 + Math.random() * 0.35,
      });
    }

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    let time = 0;
    const render = () => {
      time += 0.002;
      ctx.clearRect(0, 0, width, height);

      // Draw premium radial gradient background spotlight
      // Spotlight slowly drifts in a circular motion
      const driftX = width / 2 + Math.cos(time * 2) * 50;
      const driftY = height / 2 + Math.sin(time * 3) * 30;
      const gradient = ctx.createRadialGradient(driftX, driftY, 50, width / 2, height / 2, Math.max(width, height));
      gradient.addColorStop(0, "#FCFAF7"); // Warm highlight
      gradient.addColorStop(1, "#FAF8F5"); // Premium Alabaster edge
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Apply Paper noise overlay
      const pattern = ctx.createPattern(noiseCanvas, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw dust particles
      ctx.fillStyle = "rgba(111, 78, 55, 0.4)"; // soft brown dust
      dustParticles.forEach((p) => {
        // Brownian motion
        p.vx += (Math.random() - 0.5) * 0.02;
        p.vy += (Math.random() - 0.5) * 0.02;
        // Limit speed
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (speed > 0.3) {
          p.vx = (p.vx / speed) * 0.3;
          p.vy = (p.vy / speed) * 0.3;
        }

        p.x += p.vx;
        p.y += p.vy;

        // Wrap around bounds
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Fade in/out cycle
        p.alpha += (p.baseAlpha - p.alpha) * 0.05;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(111, 78, 55, ${p.alpha})`;
        ctx.fill();
      });

      frameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frameId);
    };
  }, []);

  // 3. Local Canvas Animation Loops
  useEffect(() => {
    // Check references
    if (!canvas1Ref.current || !canvas2Ref.current || !canvas3Ref.current) return;
    
    // Panel 1: Code and Circuity
    const c1 = canvas1Ref.current;
    const ctx1 = c1.getContext("2d");
    
    // Panel 2: Neural Connection network
    const c2 = canvas2Ref.current;
    const ctx2 = c2.getContext("2d");

    // Panel 3: Flowing Wave grid
    const c3 = canvas3Ref.current;
    const ctx3 = c3.getContext("2d");

    if (!ctx1 || !ctx2 || !ctx3) return;

    let frameId: number;
    let w1 = (c1.width = c1.offsetWidth);
    let h1 = (c1.height = c1.offsetHeight);
    let w2 = (c2.width = c2.offsetWidth);
    let h2 = (c2.height = c2.offsetHeight);
    let w3 = (c3.width = c3.offsetWidth);
    let h3 = (c3.height = c3.offsetHeight);

    const onResize = () => {
      if (c1) { w1 = c1.width = c1.offsetWidth; h1 = c1.height = c1.offsetHeight; }
      if (c2) { w2 = c2.width = c2.offsetWidth; h2 = c2.height = c2.offsetHeight; }
      if (c3) { w3 = c3.width = c3.offsetWidth; h3 = c3.height = c3.offsetHeight; }
    };
    window.addEventListener("resize", onResize);

    // --- PANEL 1 STATE: Monospace Code Columns & Circuit paths ---
    const codeColsCount = Math.floor(w1 / 50);
    const codeLines: Array<{ x: number; y: number; chars: string[]; speed: number }> = [];
    for (let i = 0; i < codeColsCount; i++) {
      codeLines.push({
        x: i * 50 + 15,
        y: Math.random() * -h1,
        chars: Array.from({ length: 12 }, () => (Math.random() > 0.5 ? "0" : "1")),
        speed: 1.0 + Math.random() * 2.0,
      });
    }

    // Branching Circuit Terminals
    const circuits: Array<{
      points: Array<{ x: number; y: number }>;
      progress: number;
      speed: number;
      pulseX: number;
      pulseY: number;
    }> = [];
    for (let i = 0; i < 4; i++) {
      const startX = w1 * 0.4 + (Math.random() - 0.5) * w1 * 0.2;
      const startY = h1 * 0.5 + (Math.random() - 0.5) * h1 * 0.4;
      circuits.push({
        points: [
          { x: startX, y: startY },
          { x: startX + (Math.random() - 0.5) * 80, y: startY + (Math.random() - 0.5) * 80 },
          { x: startX + (Math.random() - 0.5) * 150, y: startY + (Math.random() - 0.5) * 150 },
        ],
        progress: 0,
        speed: 0.005 + Math.random() * 0.005,
        pulseX: 0,
        pulseY: 0,
      });
    }

    // --- PANEL 2 STATE: Neural Nodes ---
    const nodeCount = 55;
    const nodes: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
    }> = [];
    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * w2,
        y: Math.random() * h2,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: 1.2 + Math.random() * 2.2,
      });
    }

    // --- PANEL 3 STATE: Wave grid ---
    const gridCols = 24;
    const gridRows = 16;

    let elapsed = 0;
    const loop = () => {
      elapsed += 1;
      const prog = scrollProgRef.current;

      // --- 1. RENDER PANEL 1: SOFTWARE POWERHOUSE (Progress: 0.0 - 0.45) ---
      if (prog < 0.45) {
        ctx1.clearRect(0, 0, w1, h1);

        // Falling monospace code lines
        ctx1.font = "10px monospace";
        ctx1.fillStyle = "rgba(166, 123, 91, 0.09)"; // Warm sand monospace
        codeLines.forEach((line) => {
          line.y += line.speed;
          if (line.y > h1) {
            line.y = -120;
            line.chars = Array.from({ length: 12 }, () => (Math.random() > 0.5 ? "0" : "1"));
          }
          line.chars.forEach((c, idx) => {
            ctx1.fillText(c, line.x, line.y + idx * 12);
          });
        });

        // Circuity networks paths drawing
        ctx1.lineWidth = 1.0;
        ctx1.strokeStyle = "rgba(166, 123, 91, 0.12)";
        circuits.forEach((c) => {
          ctx1.beginPath();
          ctx1.moveTo(c.points[0].x, c.points[0].y);
          for (let i = 1; i < c.points.length; i++) {
            ctx1.lineTo(c.points[i].x, c.points[i].y);
          }
          ctx1.stroke();

          // terminal point nodes
          ctx1.fillStyle = "rgba(166, 123, 91, 0.2)";
          ctx1.beginPath();
          ctx1.arc(c.points[0].x, c.points[0].y, 3, 0, Math.PI * 2);
          ctx1.fill();

          // pulse particle traveling along lines
          c.progress += c.speed;
          if (c.progress > 1) {
            c.progress = 0;
          }
          const ptCount = c.points.length;
          const segment = 1 / (ptCount - 1);
          const segIdx = Math.min(Math.floor(c.progress / segment), ptCount - 2);
          const segProgress = (c.progress - segIdx * segment) / segment;

          const pStart = c.points[segIdx];
          const pEnd = c.points[segIdx + 1];
          c.pulseX = pStart.x + (pEnd.x - pStart.x) * segProgress;
          c.pulseY = pStart.y + (pEnd.y - pStart.y) * segProgress;

          ctx1.fillStyle = "rgba(166, 123, 91, 0.6)"; // glowing signal
          ctx1.beginPath();
          ctx1.arc(c.pulseX, c.pulseY, 2.5, 0, Math.PI * 2);
          ctx1.fill();
        });
      }

      // --- 2. RENDER PANEL 2: NEURAL CONNECTIONS (Progress: 0.15 - 0.8) ---
      if (prog > 0.15 && prog < 0.8) {
        ctx2.clearRect(0, 0, w2, h2);

        // Drift nodes
        nodes.forEach((n) => {
          // Slow mouse force attraction/repulsion if target coords exist
          const mX = (mouse2.current.targetX + 1) * 0.5 * w2;
          const mY = (mouse2.current.targetY + 1) * 0.5 * h2;
          
          if (mouse2.current.targetX !== 0 || mouse2.current.targetY !== 0) {
            const dx = mX - n.x;
            const dy = mY - n.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 180 && dist > 10) {
              const pull = (180 - dist) * 0.0001; // subtle pull force
              n.vx += dx * pull;
              n.vy += dy * pull;
            }
          }

          // friction
          n.vx *= 0.98;
          n.vy *= 0.98;

          n.x += n.vx;
          n.y += n.vy;

          // bounds check
          if (n.x < 0) { n.x = w2; n.vx *= -1; }
          if (n.x > w2) { n.x = 0; n.vx *= -1; }
          if (n.y < 0) { n.y = h2; n.vy *= -1; }
          if (n.y > h2) { n.y = 0; n.vy *= -1; }

          ctx2.fillStyle = "rgba(166, 123, 91, 0.35)";
          ctx2.beginPath();
          ctx2.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx2.fill();
        });

        // Draw connections dynamically
        ctx2.lineWidth = 0.8;
        for (let i = 0; i < nodeCount; i++) {
          for (let j = i + 1; j < nodeCount; j++) {
            const dx = nodes[i].x - nodes[j].x;
            const dy = nodes[i].y - nodes[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 110) {
              const opacity = (1.0 - dist / 110) * 0.15;
              ctx2.strokeStyle = `rgba(166, 123, 91, ${opacity})`;
              ctx2.beginPath();
              ctx2.moveTo(nodes[i].x, nodes[i].y);
              ctx2.lineTo(nodes[j].x, nodes[j].y);
              ctx2.stroke();
            }
          }
        }
      }

      // --- 3. RENDER PANEL 3: FLOWING NETWORK GRID (Progress: 0.55 - 1.0) ---
      if (prog > 0.55) {
        ctx3.clearRect(0, 0, w3, h3);

        const colSpacing = w3 / (gridCols - 1);
        const rowSpacing = h3 / (gridRows - 1);

        ctx3.fillStyle = "rgba(166, 123, 91, 0.15)";
        
        // Render nodes and wave links
        for (let c = 0; c < gridCols; c++) {
          for (let r = 0; r < gridRows; r++) {
            const baseX = c * colSpacing;
            const baseY = r * rowSpacing;

            // Sine wave height calculations
            const angle = elapsed * 0.015 + c * 0.2 + r * 0.1;
            let offsetHeight = Math.sin(angle) * 12;

            // Mouse hover ripple
            const mX = (mouse3.current.targetX + 1) * 0.5 * w3;
            const mY = (mouse3.current.targetY + 1) * 0.5 * h3;

            if (mouse3.current.targetX !== 0 || mouse3.current.targetY !== 0) {
              const dx = mX - baseX;
              const dy = mY - baseY;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 150) {
                const bubble = Math.exp(-(dist * dist) / 4500) * 35; // Gaussian push
                offsetHeight += bubble;
              }
            }

            const x = baseX;
            const y = baseY + offsetHeight;

            ctx3.beginPath();
            ctx3.arc(x, y, 1.2, 0, Math.PI * 2);
            ctx3.fill();
          }
        }
      }

      frameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frameId);
    };
  }, []);

  // 4. Interpolated 3D tilt & translate loop
  useEffect(() => {
    let frameId: number;

    const lerpLoop = () => {
      // Interpolate coordinates
      mouse1.current.x += (mouse1.current.targetX - mouse1.current.x) * 0.08;
      mouse1.current.y += (mouse1.current.targetY - mouse1.current.y) * 0.08;

      mouse2.current.x += (mouse2.current.targetX - mouse2.current.x) * 0.08;
      mouse2.current.y += (mouse2.current.targetY - mouse2.current.y) * 0.08;

      mouse3.current.x += (mouse3.current.targetX - mouse3.current.x) * 0.08;
      mouse3.current.y += (mouse3.current.targetY - mouse3.current.y) * 0.08;

      // Apply transformations to image wrappers (tilt max 3 degrees, translation max 20px)
      if (img1ContainerRef.current) {
        const tiltX = -mouse1.current.y * 3.0;
        const tiltY = mouse1.current.x * 3.0;
        const tx = mouse1.current.x * 22;
        const ty = mouse1.current.y * 22;
        img1ContainerRef.current.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translate3d(${tx}px, ${ty}px, 0)`;
      }

      if (img2ContainerRef.current) {
        const tiltX = -mouse2.current.y * 3.0;
        const tiltY = mouse2.current.x * 3.0;
        const tx = mouse2.current.x * 22;
        const ty = mouse2.current.y * 22;
        img2ContainerRef.current.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translate3d(${tx}px, ${ty}px, 0)`;
      }

      if (img3ContainerRef.current) {
        const tiltX = -mouse3.current.y * 3.0;
        const tiltY = mouse3.current.x * 3.0;
        const tx = mouse3.current.x * 22;
        const ty = mouse3.current.y * 22;
        img3ContainerRef.current.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translate3d(${tx}px, ${ty}px, 0)`;
      }

      frameId = requestAnimationFrame(lerpLoop);
    };

    lerpLoop();

    return () => cancelAnimationFrame(frameId);
  }, []);

  // Mouse move event bindings per panel
  const handleMouseMove = (panelIdx: number) => (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1; // scale from -1 to 1
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    if (panelIdx === 1) {
      mouse1.current.targetX = x;
      mouse1.current.targetY = y;
    } else if (panelIdx === 2) {
      mouse2.current.targetX = x;
      mouse2.current.targetY = y;
    } else if (panelIdx === 3) {
      mouse3.current.targetX = x;
      mouse3.current.targetY = y;
    }
  };

  const handleMouseLeave = (panelIdx: number) => () => {
    if (panelIdx === 1) {
      mouse1.current.targetX = 0;
      mouse1.current.targetY = 0;
    } else if (panelIdx === 2) {
      mouse2.current.targetX = 0;
      mouse2.current.targetY = 0;
    } else if (panelIdx === 3) {
      mouse3.current.targetX = 0;
      mouse3.current.targetY = 0;
    }
  };

  return (
    <div ref={containerRef} className={styles.wrapper}>
      <div className={styles.stickyContainer}>
        {/* Global background noise + radial light + dust */}
        <canvas ref={bgCanvasRef} className={styles.backgroundCanvas} />

        {/* Horizontal scroll track */}
        <div ref={trackRef} className={styles.track}>
          
          {/* PANEL 0: INTRO PANEL */}
          <div className={`${styles.panel} ${styles.introPanel}`}>
            <div className={styles.introContent}>
              <div className={styles.mask}>
                <span
                  ref={(el) => { if (el) textIntroLines.current[0] = el; }}
                  className={styles.introLabel}
                  style={{ display: "inline-block" }}
                >
                  ( ABOUT SEMIKOLEN )
                </span>
              </div>
              <div className={styles.mask}>
                <span
                  ref={(el) => { if (el) textIntroLines.current[1] = el; }}
                  className={styles.introHeading}
                  style={{ display: "inline-block" }}
                >
                  At SemiKolen, we are at the forefront of innovation in software engineering.
                </span>
              </div>
              <div className={styles.mask}>
                <span
                  ref={(el) => { if (el) textIntroLines.current[2] = el; }}
                  className={styles.introSubtext}
                  style={{ display: "inline-block" }}
                >
                  We house a diverse portfolio of subsidiaries, each specializing in unique aspects of technology.
                </span>
              </div>
            </div>
          </div>

          {/* PANEL 1: SEMIKOLEN.IO (SOFTWARE POWERHOUSE) */}
          <div
            className={styles.panel}
            onMouseMove={handleMouseMove(1)}
            onMouseLeave={handleMouseLeave(1)}
          >
            {/* Drifting circuitry overlay */}
            <canvas ref={canvas1Ref} className={styles.localCanvas} />

            <div className={styles.panelContent}>
              <div className={styles.textSide}>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text1Lines.current[0] = el; }}
                    className={styles.metaLabel}
                    style={{ display: "inline-block" }}
                  >
                    01 // SOFTWARE POWERHOUSE
                  </span>
                </div>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text1Lines.current[1] = el; }}
                    className={styles.heading}
                    style={{ display: "inline-block" }}
                  >
                    SEMIKOLEN.IO
                  </span>
                </div>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text1Lines.current[2] = el; }}
                    className={styles.description}
                    style={{ display: "inline-block" }}
                  >
                    Is our dedicated software engineering company, where we harness the power of code to create cutting-edge solutions. From bespoke applications to scalable software systems, SemiKolen.io is where the future is coded.
                  </span>
                </div>
              </div>

              <div className={styles.imageSide}>
                <div ref={img1ContainerRef} className={styles.imageWrapper}>
                  <img
                    ref={img1Ref}
                    src="/images/software_engineering.jpg"
                    alt="Software Engineering Powerhouse"
                    className={styles.panelImage}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* PANEL 2: SEMIKOLEN.AI (NEURAL INTELLIGENCE) */}
          <div
            className={styles.panel}
            onMouseMove={handleMouseMove(2)}
            onMouseLeave={handleMouseLeave(2)}
          >
            {/* Neural nodes connections overlay */}
            <canvas ref={canvas2Ref} className={styles.localCanvas} />

            <div className={styles.panelContent}>
              <div className={styles.textSide}>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text2Lines.current[0] = el; }}
                    className={styles.metaLabel}
                    style={{ display: "inline-block" }}
                  >
                    02 // NEURAL INTELLIGENCE
                  </span>
                </div>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text2Lines.current[1] = el; }}
                    className={styles.heading}
                    style={{ display: "inline-block" }}
                  >
                    SEMIKOLEN.AI
                  </span>
                </div>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text2Lines.current[2] = el; }}
                    className={styles.description}
                    style={{ display: "inline-block" }}
                  >
                    Leveraging the potential of Artificial Intelligence, SemiKolen.ai pioneers advancements in machine learning, natural language processing, and data analytics. Our AI-driven solutions are designed to transform industries and redefine possibilities.
                  </span>
                </div>
              </div>

              <div className={styles.imageSide}>
                <div ref={img2ContainerRef} className={styles.imageWrapper}>
                  <img
                    ref={img2Ref}
                    src="/images/artificial_intelligence.jpg"
                    alt="Neural AI Intelligence"
                    className={styles.panelImage}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* PANEL 3: SEMIKOLEN.ORG (DIGITAL EDUCATION) */}
          <div
            className={styles.panel}
            onMouseMove={handleMouseMove(3)}
            onMouseLeave={handleMouseLeave(3)}
          >
            {/* Flowing grid wave nodes overlay */}
            <canvas ref={canvas3Ref} className={styles.localCanvas} />

            <div className={styles.panelContent}>
              <div className={styles.textSide}>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text3Lines.current[0] = el; }}
                    className={styles.metaLabel}
                    style={{ display: "inline-block" }}
                  >
                    03 // DIGITAL EDUCATION
                  </span>
                </div>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text3Lines.current[1] = el; }}
                    className={styles.heading}
                    style={{ display: "inline-block" }}
                  >
                    SEMIKOLEN.ORG
                  </span>
                </div>
                <div className={styles.mask}>
                  <span
                    ref={(el) => { if (el) text3Lines.current[2] = el; }}
                    className={styles.description}
                    style={{ display: "inline-block" }}
                  >
                    Empowering the next generation of tech enthusiasts, SemiKolen.org serves as our training institute. Here, we nurture talent, providing hands-on learning experiences and industry-relevant education. We believe in shaping future leaders in the tech landscape.
                  </span>
                </div>
              </div>

              <div className={styles.imageSide}>
                <div ref={img3ContainerRef} className={styles.imageWrapper}>
                  <img
                    ref={img3Ref}
                    src="/images/tech_institute.jpg"
                    alt="Digital Tech Institute Education"
                    className={styles.panelImage}
                  />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
