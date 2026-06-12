"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import styles from "./page.module.css";
import dynamic from "next/dynamic";

// Dynamically import HeroScene client-side only
const HeroScene = dynamic(() => import("./components/HeroScene"), {
  ssr: false,
});

// Register ScrollTrigger client-side
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activePortal, setActivePortal] = useState<string | null>(null);
  const [hoveredBuilding, setHoveredBuilding] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [errorLog, setErrorLog] = useState<string | null>(null);

  // Refs to dynamic lights in background canvas for theme-matching transitions
  const bgAmbientLightRef = useRef<THREE.AmbientLight | null>(null);
  const bgPointLightRef = useRef<THREE.PointLight | null>(null);
  const bgCityLightRef = useRef<THREE.DirectionalLight | null>(null);

  // Sync state to root html element
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Global error listener for debugging
  useEffect(() => {
    const handleError = (e: ErrorEvent) => {
      setErrorLog(prev => (prev ? prev + "\n" : "") + `${e.message} at ${e.filename}:${e.lineno}:${e.colno}`);
    };
    const handleRejection = (e: PromiseRejectionEvent) => {
      setErrorLog(prev => (prev ? prev + "\n" : "") + `Unhandled Rejection: ${e.reason?.message || e.reason}`);
    };
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);
    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  // Adjust background canvas lighting when the website theme changes
  useEffect(() => {
    if (!isLoaded) return;
    const isDark = theme === "dark";
    if (bgAmbientLightRef.current) {
      bgAmbientLightRef.current.intensity = isDark ? 0.22 : 0.65;
      bgAmbientLightRef.current.color.set(isDark ? "#2A3E5C" : "#ffffff");
    }
    if (bgPointLightRef.current) {
      bgPointLightRef.current.intensity = isDark ? 0.35 : 1.4;
      bgPointLightRef.current.color.set(isDark ? "#1A1F2B" : "#a38772");
    }
    if (bgCityLightRef.current) {
      bgCityLightRef.current.intensity = isDark ? 0.45 : 1.4;
      bgCityLightRef.current.color.set(isDark ? "#7CA7FF" : "#fff0e0");
    }
  }, [theme, isLoaded]);

  const hoveredBuildingRef = useRef<string | null>(null);
  const updateHoveredBuilding = (val: string | null) => {
    if (hoveredBuildingRef.current !== val) {
      hoveredBuildingRef.current = val;
      setHoveredBuilding(val);
    }
  };

  // References for WebGL Canvases
  const preloaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const laptopCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const divisionCanvases = [
    useRef<HTMLCanvasElement | null>(null), // .io
    useRef<HTMLCanvasElement | null>(null), // .ai
    useRef<HTMLCanvasElement | null>(null), // .org
  ];

  // Mouse coords
  const mouse = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const introFinished = useRef(false);
  const introTimeline = useRef<gsap.core.Timeline | null>(null);

  // Skip intro
  const skipIntro = () => {
    introFinished.current = true;
    if (introTimeline.current) {
      introTimeline.current.kill();
    }
    setIsLoaded(true);
  };

  // Keyboard shortcut: press Space to skip intro
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isLoaded) {
        e.preventDefault();
        skipIntro();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoaded]);

  // Lenis Scroll Setup
  useEffect(() => {
    if (!isLoaded) return;
    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
    });

    const onScroll = () => {
      ScrollTrigger.update();
      setScrolled(window.scrollY > 40);
    };

    lenis.on("scroll", onScroll);

    const updateLenis = (time: number) => {
      lenis.raf(time);
      requestAnimationFrame(updateLenis);
    };
    requestAnimationFrame(updateLenis);

    return () => {
      lenis.destroy();
    };
  }, [isLoaded]);

  // Custom Cursor
  useEffect(() => {
    if (!isLoaded) return;
    const cursorDot = document.getElementById("custom-cursor");
    const cursorRing = document.getElementById("custom-cursor-ring");

    let ringX = 0, ringY = 0;
    let dotX = 0, dotY = 0;
    let clientX = 0, clientY = 0;

    const onMouseMove = (e: MouseEvent) => {
      clientX = e.clientX;
      clientY = e.clientY;
    };
    window.addEventListener("mousemove", onMouseMove);

    const addHoverClass = () => document.body.classList.add("hovering-link");
    const removeHoverClass = () => document.body.classList.remove("hovering-link");

    const setupInteractiveHover = () => {
      const interactiveEls = document.querySelectorAll("a, button, [role='button'], .terminalButton");
      interactiveEls.forEach((el) => {
        el.addEventListener("mouseenter", addHoverClass);
        el.addEventListener("mouseleave", removeHoverClass);
      });
    };
    setTimeout(setupInteractiveHover, 1000);

    let frameId: number;
    const updateCursor = () => {
      ringX += (clientX - ringX) * 0.12;
      ringY += (clientY - ringY) * 0.12;
      dotX += (clientX - dotX) * 0.35;
      dotY += (clientY - dotY) * 0.35;

      if (cursorRing) {
        cursorRing.style.left = `${ringX}px`;
        cursorRing.style.top = `${ringY}px`;
      }
      if (cursorDot) {
        cursorDot.style.left = `${dotX}px`;
        cursorDot.style.top = `${dotY}px`;
      }

      frameId = requestAnimationFrame(updateCursor);
    };
    updateCursor();

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      cancelAnimationFrame(frameId);
    };
  }, [isLoaded]);

  // Navbar Scroll shrink tracker
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Full-Screen 3D Typography Logo Reveal Sequence (WebGL)
  useEffect(() => {
    if (!preloaderCanvasRef.current || isLoaded) return;

    const canvas = preloaderCanvasRef.current;
    const scene = new THREE.Scene();
    
    // Warm beige scene background & fog
    scene.fog = new THREE.FogExp2(0xf5efe6, 0.012);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 36);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xf5efe6, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lighting config (Premium warm studio)
    const ambientLight = new THREE.AmbientLight(0xfff8ee, 0.7);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xfff0e0, 1.4);
    directionalLight.position.set(10, 20, 15);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    scene.add(directionalLight);

    const fillLight = new THREE.DirectionalLight(0xdac0a3, 0.5);
    fillLight.position.set(-15, -10, 10);
    scene.add(fillLight);

    // Specular Light Sweep point source
    const sweepLight = new THREE.PointLight(0xfff6eb, 0, 40);
    sweepLight.position.set(-15, 2.0, 4.0);
    scene.add(sweepLight);

    // Dynamic background grids & network node worlds
    const bgGroup = new THREE.Group();
    bgGroup.position.set(0, 0, -8);
    scene.add(bgGroup);

    const gridHelper = new THREE.GridHelper(60, 30, 0xdac0a3, 0xeadbc8);
    gridHelper.rotation.x = Math.PI / 2;
    bgGroup.add(gridHelper);

    const networkCount = 40;
    const networkNodes: THREE.Vector3[] = [];
    for (let i = 0; i < networkCount; i++) {
      networkNodes.push(new THREE.Vector3(
        (Math.random() - 0.5) * 45,
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 5
      ));
    }

    const networkGeo = new THREE.BufferGeometry().setFromPoints(networkNodes);
    const networkMat = new THREE.PointsMaterial({
      size: 0.25,
      color: 0xa67b5b,
      transparent: true,
      opacity: 0.35,
    });
    const networkPoints = new THREE.Points(networkGeo, networkMat);
    bgGroup.add(networkPoints);

    const linePoints: THREE.Vector3[] = [];
    for (let i = 0; i < networkCount; i++) {
      for (let j = i + 1; j < networkCount; j++) {
        const dist = networkNodes[i].distanceTo(networkNodes[j]);
        if (dist < 8) {
          linePoints.push(networkNodes[i]);
          linePoints.push(networkNodes[j]);
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xeadbc8,
      transparent: true,
      opacity: 0.18,
    });
    const networkLines = new THREE.LineSegments(lineGeo, lineMat);
    bgGroup.add(networkLines);

    // Typography Material (Metallic warm bronze)
    const logoMaterial = new THREE.MeshStandardMaterial({
      color: 0xa67b5b,
      roughness: 0.15,
      metalness: 0.9,
      emissive: 0x6f4e37,
      emissiveIntensity: 0.1,
    });

    const suffixMaterial = new THREE.MeshStandardMaterial({
      color: 0xa67b5b,
      roughness: 0.2,
      metalness: 0.85,
      emissive: 0x06b6d4, // Cyan tech highlight for suffixes
      emissiveIntensity: 0.1,
    });

    // Typography paths
    const spacing = 2.4;
    const startX = -9.6;

    const letterDefs = [
      // S
      {
        strokes: [
          [
            new THREE.Vector3(0.6, 1.1, 0),
            new THREE.Vector3(0.0, 1.4, 0),
            new THREE.Vector3(-0.6, 0.7, 0),
            new THREE.Vector3(0.6, -0.7, 0),
            new THREE.Vector3(0.0, -1.4, 0),
            new THREE.Vector3(-0.6, -1.1, 0)
          ]
        ]
      },
      // E
      {
        strokes: [
          [
            new THREE.Vector3(0.6, 1.4, 0),
            new THREE.Vector3(-0.6, 1.4, 0),
            new THREE.Vector3(-0.6, -1.4, 0),
            new THREE.Vector3(0.6, -1.4, 0)
          ],
          [
            new THREE.Vector3(-0.6, 0.0, 0),
            new THREE.Vector3(0.3, 0.0, 0)
          ]
        ]
      },
      // M
      {
        strokes: [
          [
            new THREE.Vector3(-0.7, -1.4, 0),
            new THREE.Vector3(-0.7, 1.4, 0),
            new THREE.Vector3(0.0, 0.0, 0),
            new THREE.Vector3(0.7, 1.4, 0),
            new THREE.Vector3(0.7, -1.4, 0)
          ]
        ]
      },
      // I
      {
        strokes: [
          [
            new THREE.Vector3(0.0, 1.4, 0),
            new THREE.Vector3(0.0, -1.4, 0)
          ]
        ]
      },
      // K
      {
        strokes: [
          [
            new THREE.Vector3(-0.6, 1.4, 0),
            new THREE.Vector3(-0.6, -1.4, 0)
          ],
          [
            new THREE.Vector3(0.6, 1.4, 0),
            new THREE.Vector3(-0.6, 0.0, 0),
            new THREE.Vector3(0.6, -1.4, 0)
          ]
        ]
      },
      // O
      {
        strokes: [
          [
            new THREE.Vector3(0.0, 1.4, 0),
            new THREE.Vector3(0.7, 0.8, 0),
            new THREE.Vector3(0.7, -0.8, 0),
            new THREE.Vector3(0.0, -1.4, 0),
            new THREE.Vector3(-0.7, -0.8, 0),
            new THREE.Vector3(-0.7, 0.8, 0),
            new THREE.Vector3(0.0, 1.4, 0)
          ]
        ]
      },
      // L
      {
        strokes: [
          [
            new THREE.Vector3(-0.6, 1.4, 0),
            new THREE.Vector3(-0.6, -1.4, 0),
            new THREE.Vector3(0.6, -1.4, 0)
          ]
        ]
      },
      // E
      {
        strokes: [
          [
            new THREE.Vector3(0.6, 1.4, 0),
            new THREE.Vector3(-0.6, 1.4, 0),
            new THREE.Vector3(-0.6, -1.4, 0),
            new THREE.Vector3(0.6, -1.4, 0)
          ],
          [
            new THREE.Vector3(-0.6, 0.0, 0),
            new THREE.Vector3(0.3, 0.0, 0)
          ]
        ]
      },
      // N
      {
        strokes: [
          [
            new THREE.Vector3(-0.7, -1.4, 0),
            new THREE.Vector3(-0.7, 1.4, 0),
            new THREE.Vector3(0.7, -1.4, 0),
            new THREE.Vector3(0.7, 1.4, 0)
          ]
        ]
      }
    ];

    const suffixDefs = {
      io: [
        [new THREE.Vector3(0.0, -1.3, 0), new THREE.Vector3(0.0, -1.4, 0)],
        [new THREE.Vector3(0.3, -1.4, 0), new THREE.Vector3(0.3, 1.4, 0)],
        [
          new THREE.Vector3(1.0, 1.4, 0),
          new THREE.Vector3(1.5, 0.8, 0),
          new THREE.Vector3(1.5, -0.8, 0),
          new THREE.Vector3(1.0, -1.4, 0),
          new THREE.Vector3(0.5, -0.8, 0),
          new THREE.Vector3(0.5, 0.8, 0),
          new THREE.Vector3(1.0, 1.4, 0)
        ]
      ],
      ai: [
        [new THREE.Vector3(0.0, -1.3, 0), new THREE.Vector3(0.0, -1.4, 0)],
        [
          new THREE.Vector3(0.3, -1.4, 0),
          new THREE.Vector3(0.75, 1.4, 0),
          new THREE.Vector3(1.2, -1.4, 0)
        ],
        [new THREE.Vector3(0.55, -0.2, 0), new THREE.Vector3(0.95, -0.2, 0)],
        [new THREE.Vector3(1.6, -1.4, 0), new THREE.Vector3(1.6, 1.4, 0)]
      ],
      org: [
        [new THREE.Vector3(0.0, -1.3, 0), new THREE.Vector3(0.0, -1.4, 0)],
        [
          new THREE.Vector3(0.8, 1.4, 0),
          new THREE.Vector3(1.3, 0.8, 0),
          new THREE.Vector3(1.3, -0.8, 0),
          new THREE.Vector3(0.8, -1.4, 0),
          new THREE.Vector3(0.3, -0.8, 0),
          new THREE.Vector3(0.3, 0.8, 0),
          new THREE.Vector3(0.8, 1.4, 0)
        ],
        [
          new THREE.Vector3(1.7, -1.4, 0),
          new THREE.Vector3(1.7, 1.4, 0),
          new THREE.Vector3(2.2, 1.4, 0),
          new THREE.Vector3(2.2, 0.2, 0),
          new THREE.Vector3(1.7, 0.2, 0)
        ],
        [new THREE.Vector3(1.9, 0.2, 0), new THREE.Vector3(2.3, -1.4, 0)],
        [
          new THREE.Vector3(3.2, 0.6, 0),
          new THREE.Vector3(3.2, 1.4, 0),
          new THREE.Vector3(2.6, 1.4, 0),
          new THREE.Vector3(2.6, -1.4, 0),
          new THREE.Vector3(3.2, -1.4, 0),
          new THREE.Vector3(3.2, 0.0, 0),
          new THREE.Vector3(2.9, 0.0, 0)
        ]
      ]
    };

    // Helper to generate dynamic sub-tube shapes
    const createStrokeGeometry = (points: THREE.Vector3[], progress: number, thickness: number): THREE.BufferGeometry => {
      if (points.length < 2 || progress < 0.02) {
        return new THREE.BufferGeometry();
      }
      
      try {
        const curve = new THREE.CatmullRomCurve3(points);
        const subPoints: THREE.Vector3[] = [];
        const divisions = Math.max(4, Math.floor(50 * progress));
        for (let i = 0; i <= divisions; i++) {
          const pt = curve.getPointAt((i / divisions) * progress);
          if (pt) {
            subPoints.push(pt);
          }
        }
        
        if (subPoints.length < 2) {
          return new THREE.BufferGeometry();
        }

        // Check if all subPoints are essentially the same point to avoid degenerate curves
        let isDegenerate = true;
        for (let i = 1; i < subPoints.length; i++) {
          if (subPoints[i].distanceTo(subPoints[0]) > 0.01) {
            isDegenerate = false;
            break;
          }
        }
        if (isDegenerate) {
          return new THREE.BufferGeometry();
        }

        const subCurve = new THREE.CatmullRomCurve3(subPoints);
        return new THREE.TubeGeometry(subCurve, 32, thickness, 8, false);
      } catch (e) {
        return new THREE.BufferGeometry();
      }
    };

    // Instantiate letter mesh groups
    const lettersGroup = new THREE.Group();
    scene.add(lettersGroup);

    const letterMeshesList = letterDefs.map((def, letterIdx) => {
      const group = new THREE.Group();
      lettersGroup.add(group);

      const strokeMeshes = def.strokes.map(strokePoints => {
        const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.BufferGeometry(), logoMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.visible = false;
        group.add(mesh);
        return { points: strokePoints, mesh };
      });

      return { group, strokeMeshes, baseIndex: letterIdx };
    });

    // Instantiate Suffix lists
    const suffixGroupIo = new THREE.Group();
    suffixGroupIo.position.set(10.8, 0, 0);
    lettersGroup.add(suffixGroupIo);
    const suffixIoMeshes = suffixDefs.io.map(strokePoints => {
      const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.BufferGeometry(), suffixMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      suffixGroupIo.add(mesh);
      return { points: strokePoints, mesh };
    });

    const suffixGroupAi = new THREE.Group();
    suffixGroupAi.position.set(10.8, 0, 0);
    lettersGroup.add(suffixGroupAi);
    const suffixAiMeshes = suffixDefs.ai.map(strokePoints => {
      const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.BufferGeometry(), suffixMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      suffixGroupAi.add(mesh);
      return { points: strokePoints, mesh };
    });

    const suffixGroupOrg = new THREE.Group();
    suffixGroupOrg.position.set(10.8, 0, 0);
    lettersGroup.add(suffixGroupOrg);
    const suffixOrgMeshes = suffixDefs.org.map(strokePoints => {
      const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.BufferGeometry(), suffixMaterial);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      suffixGroupOrg.add(mesh);
      return { points: strokePoints, mesh };
    });

    // Portal geometry centered on "O" (X = 2.4)
    const portalMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 32),
      new THREE.MeshBasicMaterial({ color: 0xf5efe6, transparent: true, opacity: 0 })
    );
    portalMesh.position.set(2.4, 0, 0.05);
    scene.add(portalMesh);

    // Spawning Swarm Particles along Curves
    const swarmCount = 300;
    const swarmGeo = new THREE.BufferGeometry();
    const swarmPositions = new Float32Array(swarmCount * 3);
    const swarmSpeeds: number[] = [];
    const swarmOffsets: THREE.Vector2[] = [];
    const swarmCurves: THREE.CatmullRomCurve3[] = [];

    const allCurves: THREE.CatmullRomCurve3[] = [];
    letterDefs.forEach((def, letterIdx) => {
      const localX = startX + letterIdx * spacing;
      def.strokes.forEach(strokePoints => {
        const translatedPoints = strokePoints.map(p => new THREE.Vector3(p.x + localX, p.y, p.z));
        allCurves.push(new THREE.CatmullRomCurve3(translatedPoints));
      });
    });

    for (let i = 0; i < swarmCount; i++) {
      swarmSpeeds.push(0.35 + Math.random() * 0.4);
      swarmOffsets.push(new THREE.Vector2((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4));
      swarmCurves.push(allCurves[Math.floor(Math.random() * allCurves.length)]);
      swarmPositions[i * 3] = 0;
      swarmPositions[i * 3 + 1] = 0;
      swarmPositions[i * 3 + 2] = 0;
    }
    swarmGeo.setAttribute("position", new THREE.BufferAttribute(swarmPositions, 3));
    const swarmMat = new THREE.PointsMaterial({
      size: 0.12,
      color: 0x6f4e37,
      transparent: true,
      opacity: 0,
    });
    const swarmPoints = new THREE.Points(swarmGeo, swarmMat);
    scene.add(swarmPoints);

    // GSAP Animation Timings configuration
    const tlState = {
      particlesProgress: 0,
      drawProgress: 0,
      thickness: 0.01,
      separation: 0,
      sweepX: -15,
      sweepInt: 0,
      suffixIoVal: 0,
      suffixAiVal: 0,
      suffixOrgVal: 0,
      logoShiftX: 0,
      cameraX: 0,
      cameraY: 0,
      cameraZ: 36,
      lookAtX: 0,
      lookAtY: 0,
      zoomProgress: 0,
    };

    const timeline = gsap.timeline({
      onComplete: () => {
        skipIntro();
      },
    });
    introTimeline.current = timeline;

    // Phase 1: Particles swarm drift
    timeline.to(tlState, { particlesProgress: 1.0, duration: 1.0, ease: "power1.inOut" });

    // Phase 2 & 3: Outlines drawing
    timeline.to(tlState, { drawProgress: 1.0, duration: 2.2, ease: "power2.inOut" });

    // Phase 4: solid 3D geometry transformation
    timeline.to(tlState, { thickness: 0.22, duration: 1.0, ease: "power3.out" }, "-=0.2");

    // Phase 5 & 6: Separation & depth camera pan & light sweep
    timeline.to(tlState, { separation: 0.8, cameraX: -3.5, cameraY: 1.0, cameraZ: 22, duration: 1.4, ease: "power2.inOut" });
    timeline.to(tlState, { sweepX: 15, sweepInt: 2.8, duration: 1.0, ease: "power1.inOut" }, "-=0.4");
    timeline.to(tlState, { separation: 0.0, cameraX: 0, cameraY: 0, cameraZ: 36, sweepInt: 0, duration: 1.2, ease: "power2.inOut" });

    // Phase 7: Morphing divisions suffix
    timeline.to(tlState, { suffixIoVal: 1.0, logoShiftX: -0.7, cameraX: 0.35, duration: 0.8, ease: "power2.out" });
    timeline.to(tlState, { suffixIoVal: 0.0, duration: 0.5, ease: "power2.in" }, "+=0.4");

    timeline.to(tlState, { suffixAiVal: 1.0, logoShiftX: -0.9, cameraX: 0.45, duration: 0.8, ease: "power2.out" });
    timeline.to(tlState, { suffixAiVal: 0.0, duration: 0.5, ease: "power2.in" }, "+=0.4");

    timeline.to(tlState, { suffixOrgVal: 1.0, logoShiftX: -1.2, cameraX: 0.6, duration: 0.8, ease: "power2.out" });
    timeline.to(tlState, { suffixOrgVal: 0.0, logoShiftX: 0.0, cameraX: 0.0, duration: 0.7, ease: "power2.inOut" }, "+=0.4");

    // Phase 8: Transition zoom into "O" portal
    timeline.to(tlState, {
      zoomProgress: 1.0,
      cameraX: 2.4,
      cameraY: 0.0,
      cameraZ: -2.0,
      lookAtX: 2.4,
      lookAtY: 0.0,
      duration: 1.3,
      ease: "power2.in",
    });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let frameId: number;
    let loopErrorCount = 0;

    const loop = () => {
      if (introFinished.current) return;
      frameId = requestAnimationFrame(loop);

      try {
        const elapsed = clock.getElapsedTime();

        // Camera coordinates
        camera.position.x = tlState.cameraX;
        camera.position.y = tlState.cameraY;
        camera.position.z = tlState.cameraZ;
        camera.lookAt(tlState.lookAtX, tlState.lookAtY, 0);

        // Light sweep
        sweepLight.position.x = tlState.sweepX;
        sweepLight.intensity = tlState.sweepInt;

        // Reacting background grid
        bgGroup.rotation.z = elapsed * 0.015;
        bgGroup.position.z = -8 - (1.0 - tlState.drawProgress) * 4;

        // Update Swarm swarming along curves
        swarmMat.opacity = tlState.particlesProgress * (1.0 - tlState.drawProgress * 0.7);
        const swarmArr = swarmGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < swarmCount; i++) {
          const speed = swarmSpeeds[i];
          const offset = swarmOffsets[i];
          const curve = swarmCurves[i];
          const t = (elapsed * speed + i * 0.03) % 1.0;
          const pt = curve.getPointAt(t);

          const angle = elapsed * 3.0 + i;
          swarmArr[i * 3] = pt.x + offset.x + Math.sin(angle) * 0.15;
          swarmArr[i * 3 + 1] = pt.y + offset.y + Math.cos(angle) * 0.15;
          swarmArr[i * 3 + 2] = pt.z + Math.sin(elapsed * 2.0 + i) * 0.15;
        }
        swarmGeo.attributes.position.needsUpdate = true;

        // Update Letter shapes & separation offsets
        lettersGroup.position.x = tlState.logoShiftX;

        letterMeshesList.forEach(letter => {
          const localX = startX + letter.baseIndex * spacing + (letter.baseIndex - 4) * tlState.separation * 0.45;
          letter.group.position.x = localX;

          // Draw progress per letter
          const startThreshold = letter.baseIndex / 12;
          const endThreshold = (letter.baseIndex + 1) / 12;
          let localProg = 0;
          if (tlState.drawProgress > startThreshold) {
            localProg = Math.min(1.0, (tlState.drawProgress - startThreshold) / (endThreshold - startThreshold));
          }

          letter.strokeMeshes.forEach(stroke => {
            if (localProg < 0.02) {
              stroke.mesh.visible = false;
            } else {
              stroke.mesh.visible = true;
              const oldGeom = stroke.mesh.geometry;
              stroke.mesh.geometry = createStrokeGeometry(stroke.points, localProg, tlState.thickness);
              if (oldGeom) oldGeom.dispose();
            }
          });
        });

        // Update morphing suffixes
        suffixIoMeshes.forEach(stroke => {
          if (tlState.suffixIoVal < 0.02) {
            stroke.mesh.visible = false;
          } else {
            stroke.mesh.visible = true;
            const oldGeom = stroke.mesh.geometry;
            stroke.mesh.geometry = createStrokeGeometry(stroke.points, tlState.suffixIoVal, tlState.thickness * 0.8);
            if (oldGeom) oldGeom.dispose();
          }
        });

        suffixAiMeshes.forEach(stroke => {
          if (tlState.suffixAiVal < 0.02) {
            stroke.mesh.visible = false;
          } else {
            stroke.mesh.visible = true;
            const oldGeom = stroke.mesh.geometry;
            stroke.mesh.geometry = createStrokeGeometry(stroke.points, tlState.suffixAiVal, tlState.thickness * 0.8);
            if (oldGeom) oldGeom.dispose();
          }
        });

        suffixOrgMeshes.forEach(stroke => {
          if (tlState.suffixOrgVal < 0.02) {
            stroke.mesh.visible = false;
          } else {
            stroke.mesh.visible = true;
            const oldGeom = stroke.mesh.geometry;
            stroke.mesh.geometry = createStrokeGeometry(stroke.points, tlState.suffixOrgVal, tlState.thickness * 0.8);
            if (oldGeom) oldGeom.dispose();
          }
        });

        // Portal mesh opacity
        portalMesh.material.opacity = Math.max(0, (tlState.zoomProgress - 0.45) * 2);

        renderer.render(scene, camera);
      } catch (err) {
        loopErrorCount++;
        console.error("[Preloader Loop Error]", err);
        // If we hit 3+ errors, skip the intro entirely to avoid a stuck state
        if (loopErrorCount >= 3) {
          skipIntro();
        }
      }
    };

    loop();

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frameId);
      scene.clear();
      renderer.dispose();
    };
  }, [isLoaded]);

  // 5. Main Background Canvas Scene (Scroll Orchestrated)
  useEffect(() => {
    if (!mainCanvasRef.current || !isLoaded) return;

    const canvas = mainCanvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 90);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0); // Transparent background to show global CSS transitions
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);
    bgAmbientLightRef.current = ambientLight;

    const pointLight = new THREE.PointLight(0xa38772, 1.4, 300);
    pointLight.position.set(40, 40, 40);
    scene.add(pointLight);
    bgPointLightRef.current = pointLight;

    // Section 1: HERO Split Innovation City (Y = 0)
    const cityGroup = new THREE.Group();
    // Position on the right side of the Hero section, tilted
    cityGroup.position.set(22, -6, 5);
    scene.add(cityGroup);

    // Dynamic city light
    const cityLight = new THREE.DirectionalLight(0xfff0e0, 1.4);
    cityLight.position.set(10, 30, 20);
    cityLight.castShadow = true;
    cityLight.shadow.mapSize.width = 512;
    cityLight.shadow.mapSize.height = 512;
    scene.add(cityLight);
    bgCityLightRef.current = cityLight;

    // Shared Materials
    const basePlateMat = new THREE.MeshStandardMaterial({
      color: 0xe4d4c2, // Warm sand
      roughness: 0.5,
      metalness: 0.1,
    });
    
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.4,
      roughness: 0.15,
      metalness: 0.85,
      transmission: 0.5,
      thickness: 0.3,
    });

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x8a634a,
      roughness: 0.3,
      metalness: 0.8,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc89f7a,
      roughness: 0.25,
      metalness: 0.9,
    });

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfff3e5,
      transparent: true,
      opacity: 0.85,
    });

    // Base Plate Cylinder
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 0.6, 48), basePlateMat);
    basePlate.position.y = -0.3;
    basePlate.receiveShadow = true;
    cityGroup.add(basePlate);

    // ── software engineering tower (.io) ──
    const towerGroup = new THREE.Group();
    towerGroup.name = "io";
    towerGroup.position.set(-3.5, 0, -3.5);
    cityGroup.add(towerGroup);

    const towerGlass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8, 2.2), glassMat);
    towerGlass.position.y = 4;
    towerGroup.add(towerGlass);

    const towerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.24, 8.04, 2.24), new THREE.MeshStandardMaterial({
      color: 0x8a634a,
      wireframe: true,
    }));
    towerFrame.position.y = 4;
    towerGroup.add(towerFrame);

    // Flowing code packets representation
    const packetCount = 6;
    const packetMeshes: THREE.Mesh[] = [];
    const packetGeo = new THREE.BoxGeometry(0.12, 0.3, 0.12);
    for (let i = 0; i < packetCount; i++) {
      const packet = new THREE.Mesh(packetGeo, glowMat);
      packet.position.set(
        (Math.random() - 0.5) * 2.1,
        Math.random() * 8,
        (Math.random() - 0.5) * 2.1
      );
      towerGroup.add(packet);
      packetMeshes.push(packet);
    }

    // ── artificial intelligence center (.ai) ──
    const aiGroup = new THREE.Group();
    aiGroup.name = "ai";
    aiGroup.position.set(3.5, 0, -3.5);
    cityGroup.add(aiGroup);

    const aiDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      glassMat
    );
    aiGroup.add(aiDome);

    const aiDomeFrame = new THREE.Mesh(
      new THREE.SphereGeometry(2.62, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xc89f7a, wireframe: true })
    );
    aiGroup.add(aiDomeFrame);

    const aiCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), glowMat);
    aiCore.position.y = 0.8;
    aiGroup.add(aiCore);

    // AI node points around center
    const aiNodeCount = 12;
    const aiNodes: THREE.Mesh[] = [];
    const nodeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    for (let i = 0; i < aiNodeCount; i++) {
      const node = new THREE.Mesh(nodeGeo, bronzeMat);
      const angle = (i / aiNodeCount) * Math.PI * 2;
      const radius = 3.2;
      node.position.set(Math.cos(angle) * radius, 0.1, Math.sin(angle) * radius);
      aiGroup.add(node);
      aiNodes.push(node);
    }

    // ── training & internship campus (.org) ──
    const campusGroup = new THREE.Group();
    campusGroup.name = "org";
    campusGroup.position.set(-4.0, 0, 3.5);
    cityGroup.add(campusGroup);

    // Staked platforms
    const floorsCount = 3;
    const floorPlates: THREE.Mesh[] = [];
    for (let i = 0; i < floorsCount; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 3.2), basePlateMat);
      plate.position.y = i * 1.8 + 0.1;
      campusGroup.add(plate);
      floorPlates.push(plate);
    }
    
    // Supporting columns & glowing class chambers
    const columnsCount = 6;
    const columns: THREE.Mesh[] = [];
    for (let i = 0; i < columnsCount; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6), bronzeMat);
      col.position.set(
        (i % 2 === 0 ? 1.8 : -1.8),
        1.8,
        (i < 2 ? -1.3 : i < 4 ? 0 : 1.3)
      );
      campusGroup.add(col);
      columns.push(col);
    }
    const labChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2), glassMat);
    labChamber.position.set(0, 0.9, 0);
    campusGroup.add(labChamber);
    
    const labGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.1), glowMat);
    labGlow.position.set(0, 0.9, 0);
    campusGroup.add(labGlow);

    // ── innovation hub (robotics & telemetry) ──
    const hubGroup = new THREE.Group();
    hubGroup.name = "hub";
    hubGroup.position.set(4.0, 0, 3.5);
    cityGroup.add(hubGroup);

    const hubCore = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16), bronzeMat);
    hubCore.position.y = 1.2;
    hubGroup.add(hubCore);

    const hubRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.12, 8, 32), goldMat);
    hubRing1.position.y = 1.2;
    cityGroup.add(hubRing1);

    const hubRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.12, 8, 32), goldMat);
    hubRing2.position.y = 1.2;
    hubRing2.rotation.x = Math.PI / 2;
    cityGroup.add(hubRing2);

    // Small flying drone meshes
    const droneCount = 3;
    const drones: THREE.Group[] = [];
    for (let i = 0; i < droneCount; i++) {
      const drone = new THREE.Group();
      const droneBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.3), bronzeMat);
      drone.add(droneBody);
      const rotor1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.25), glowMat);
      rotor1.position.y = 0.06;
      drone.add(rotor1);
      
      drone.position.set(0, 1.8 + i * 0.4, 0);
      cityGroup.add(drone);
      drones.push(drone);
    }

    // Section 2: ABOUT Division Cubes (Y = -100)
    const aboutGroup = new THREE.Group();
    aboutGroup.position.set(0, -100, 0);
    scene.add(aboutGroup);

    const boxGeo = new THREE.BoxGeometry(10, 10, 10);
    const boxMat = new THREE.MeshBasicMaterial({
      color: 0xa38772,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const box1 = new THREE.Mesh(boxGeo, boxMat);
    box1.position.set(-18, 0, -5);
    const box2 = new THREE.Mesh(boxGeo, boxMat);
    box2.position.set(0, 8, 10);
    const box3 = new THREE.Mesh(boxGeo, boxMat);
    box3.position.set(18, -4, -10);
    aboutGroup.add(box1, box2, box3);

    // Section 3: PROGRAMS wave grid (Y = -220)
    const programsGroup = new THREE.Group();
    programsGroup.position.set(0, -220, 0);
    scene.add(programsGroup);

    const waveCount = 150;
    const wavePositions = new Float32Array(waveCount * 3);
    const initialY = new Float32Array(waveCount);
    for (let i = 0; i < waveCount; i++) {
      const x = (Math.random() - 0.5) * 180;
      const y = (Math.random() - 0.5) * 40;
      const z = (Math.random() - 0.5) * 90;
      wavePositions[i * 3] = x;
      wavePositions[i * 3 + 1] = y;
      wavePositions[i * 3 + 2] = z;
      initialY[i] = y;
    }
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute("position", new THREE.BufferAttribute(wavePositions, 3));
    const waveMat = new THREE.PointsMaterial({
      size: 1.6,
      color: 0xc4a08d, // Sand Pink Wave
      transparent: true,
      opacity: 0.5,
    });
    const wavePoints = new THREE.Points(waveGeo, waveMat);
    programsGroup.add(wavePoints);

    // Section 4: Video Laptop Section Grid (Y = -340)
    const laptopBackGroup = new THREE.Group();
    laptopBackGroup.position.set(0, -340, 0);
    scene.add(laptopBackGroup);

    const meshGrid = new THREE.GridHelper(100, 16, 0xa38772, 0xd8c7b1);
    meshGrid.rotation.x = Math.PI / 4;
    laptopBackGroup.add(meshGrid);

    // Section 5: Gallery rotating torus (Y = -460)
    const galleryGroup = new THREE.Group();
    galleryGroup.position.set(0, -460, 0);
    scene.add(galleryGroup);

    const torusGeo = new THREE.TorusGeometry(14, 3.5, 12, 60);
    const torusMat = new THREE.MeshBasicMaterial({
      color: 0x7c5c3b,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const torusBack = new THREE.Mesh(torusGeo, torusMat);
    galleryGroup.add(torusBack);

    // Section 6: WHY CRAFTING & Final convergence (Y = -580)
    const finalGroup = new THREE.Group();
    finalGroup.position.set(0, -580, 0);
    scene.add(finalGroup);

    const beamCount = 60;
    const beamGeo = new THREE.BufferGeometry();
    const beamPos = new Float32Array(beamCount * 3);
    for (let i = 0; i < beamCount; i++) {
      beamPos[i * 3] = (Math.random() - 0.5) * 60;
      beamPos[i * 3 + 1] = (Math.random() - 0.5) * 60;
      beamPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    beamGeo.setAttribute("position", new THREE.BufferAttribute(beamPos, 3));
    const beamMat = new THREE.PointsMaterial({
      size: 2.2,
      color: 0xc4a08d,
      transparent: true,
      opacity: 0.75,
    });
    const beamPoints = new THREE.Points(beamGeo, beamMat);
    finalGroup.add(beamPoints);

    const bottomGrid = new THREE.GridHelper(180, 18, 0xa38772, 0xd8c7b1);
    bottomGrid.position.set(0, -15, 0);
    finalGroup.add(bottomGrid);

    // Orbit & Scroll physics
    let targetCameraY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    const raycaster = new THREE.Raycaster();
    const mouseNDC = new THREE.Vector2();

    const handleMouseMove = (event: MouseEvent) => {
      targetMouseX = (event.clientX - window.innerWidth / 2) * 0.04;
      targetMouseY = (event.clientY - window.innerHeight / 2) * 0.04;

      mouseNDC.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouseNDC.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollRatio = docHeight > 0 ? window.scrollY / docHeight : 0;
      targetCameraY = -scrollRatio * 580;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("scroll", handleScroll);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    let currentHovered: string | null = null;
    const hoverStates = {
      io: { targetScale: 1.0, currentScale: 1.0 },
      ai: { targetScale: 1.0, currentScale: 1.0 },
      org: { targetScale: 1.0, currentScale: 1.0 },
      hub: { targetScale: 1.0, currentScale: 1.0 },
    };

    // Animation Loop
    let clock = new THREE.Clock();
    let frameId: number;

    const tick = () => {
      frameId = requestAnimationFrame(tick);
      const elapsed = clock.getElapsedTime();

      // Get scroll ratio
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollRatio = docHeight > 0 ? window.scrollY / docHeight : 0;

      // 1. Raycast checking for hovered building
      raycaster.setFromCamera(mouseNDC, camera);
      const intersects = raycaster.intersectObjects(cityGroup.children, true);
      let foundName: string | null = null;
      if (intersects.length > 0) {
        let obj: THREE.Object3D | null = intersects[0].object;
        while (obj && obj !== scene) {
          if (obj.name === "io" || obj.name === "ai" || obj.name === "org" || obj.name === "hub") {
            foundName = obj.name;
            break;
          }
          obj = obj.parent;
        }
      }
      if (foundName !== currentHovered) {
        currentHovered = foundName;
        updateHoveredBuilding(foundName);
      }

      // 2. City drift rotation & cursor parallax shifts
      cityGroup.rotation.y = -Math.PI / 4 + elapsed * 0.04 + targetMouseX * 0.015;
      cityGroup.rotation.x = Math.PI / 7 + targetMouseY * 0.015;

      // 3. Animate tower code packets climbing
      packetMeshes.forEach((packet, idx) => {
        packet.position.y += 0.025;
        if (packet.position.y > 8.0) {
          packet.position.y = 0;
          packet.position.x = (Math.sin(elapsed + idx) * 0.5) * 1.8;
          packet.position.z = (Math.cos(elapsed * 0.8 + idx) * 0.5) * 1.8;
        }
        const scaleFactor = Math.max(0.1, 1.0 - (packet.position.y / 8.0));
        packet.scale.set(scaleFactor, scaleFactor, scaleFactor);
      });

      // 4. AI Center rotating core & breathing nodes
      aiCore.rotation.y = elapsed * 0.6;
      aiCore.rotation.x = elapsed * 0.3;
      aiNodes.forEach((node, idx) => {
        node.position.y = 0.1 + Math.sin(elapsed * 2.0 + idx) * 0.15;
      });

      // 5. Campus columns & classrooms scale on hover, and hub ring rotation
      hubRing1.rotation.y = elapsed * 0.4;
      hubRing2.rotation.x = Math.PI / 2 + elapsed * 0.3;
      hubRing2.rotation.y = elapsed * 0.2;
      
      drones.forEach((drone, idx) => {
        const droneAngle = elapsed * 0.8 + idx * (Math.PI * 2 / 3);
        const radius = 2.8 + Math.sin(elapsed + idx) * 0.3;
        drone.position.x = Math.cos(droneAngle) * radius;
        drone.position.z = Math.sin(droneAngle) * radius;
        drone.position.y = 1.2 + Math.sin(elapsed * 1.5 + idx) * 0.4;
        drone.children[1].rotation.y = elapsed * 10;
      });

      // 6. Scroll Growth mapping (scale on scroll)
      const growthProgress = 0.35 + Math.min(0.65, scrollRatio * 4.5);

      // 7. Smooth hover scales transitions
      Object.keys(hoverStates).forEach((key) => {
        const state = hoverStates[key as keyof typeof hoverStates];
        const isHovered = hoveredBuildingRef.current === key;
        state.targetScale = isHovered ? 1.08 : 1.0;
        state.currentScale += (state.targetScale - state.currentScale) * 0.15;
      });

      // Apply growth and hover scales
      towerGroup.scale.set(1, growthProgress * hoverStates.io.currentScale, 1);
      aiGroup.scale.setScalar(growthProgress * hoverStates.ai.currentScale);
      campusGroup.scale.set(1, growthProgress * hoverStates.org.currentScale, 1);
      hubGroup.scale.setScalar(growthProgress * hoverStates.hub.currentScale);

      box1.rotation.x = elapsed * 0.15;
      box1.rotation.y = elapsed * 0.08;
      box2.rotation.y = -elapsed * 0.12;
      box3.rotation.z = elapsed * 0.08;

      const posArr = waveGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < waveCount; i++) {
        const x = posArr[i * 3];
        posArr[i * 3 + 1] = initialY[i] + Math.sin(elapsed + x * 0.05) * 4.5;
      }
      waveGeo.attributes.position.needsUpdate = true;
      programsGroup.rotation.y = elapsed * 0.03;

      torusBack.rotation.y = elapsed * 0.1;
      torusBack.rotation.x = elapsed * 0.05;

      const beamArr = beamGeo.attributes.position.array as Float32Array;
      const progress = Math.min(1.0, Math.abs(camera.position.y + 580) / 100);
      for (let i = 0; i < beamCount; i++) {
        const factor = progress * 0.98 + 0.02;
        beamArr[i * 3] += (Math.sin(elapsed + i) * 0.05 * factor);
        beamArr[i * 3 + 1] += (Math.cos(elapsed + i) * 0.05 * factor);
      }
      beamGeo.attributes.position.needsUpdate = true;
      finalGroup.rotation.y = -elapsed * 0.04;

      camera.position.x += (targetMouseX - camera.position.x) * 0.08;
      
      const nextCameraY = targetCameraY - (targetMouseY * 0.25);
      camera.position.y += (nextCameraY - camera.position.y) * 0.08;

      if (camera.position.y < -300 && camera.position.y > -500) {
        camera.position.z += (115 - camera.position.z) * 0.08;
      } else {
        camera.position.z += (90 - camera.position.z) * 0.08;
      }

      camera.lookAt(0, camera.position.y, -5);
      renderer.render(scene, camera);
    };

    tick();

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frameId);
      scene.clear();
      renderer.dispose();
    };
  }, [isLoaded]);

  // 6. Setup Division Canvases
  useEffect(() => {
    if (!isLoaded) return;

    // .io Matrix Streams
    const canvasIo = divisionCanvases[0].current;
    if (canvasIo) {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, canvasIo.clientWidth / canvasIo.clientHeight, 0.1, 100);
      camera.position.z = 20;
      const renderer = new THREE.WebGLRenderer({ canvas: canvasIo, antialias: true, alpha: true });
      renderer.setSize(canvasIo.clientWidth, canvasIo.clientHeight);

      const count = 30;
      const lines: THREE.Line[] = [];
      for (let i = 0; i < count; i++) {
        const material = new THREE.LineBasicMaterial({ color: 0x7c5c3b, transparent: true, opacity: Math.random() * 0.8 + 0.2 });
        const points = [new THREE.Vector3(0, 8, 0), new THREE.Vector3(0, -8, 0)];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, material);
        line.position.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        scene.add(line);
        lines.push(line);
      }

      let frameId: number;
      const anim = () => {
        frameId = requestAnimationFrame(anim);
        lines.forEach((l) => {
          l.position.y -= 0.08;
          if (l.position.y < -8) {
            l.position.y = 8;
            l.position.x = (Math.random() - 0.5) * 16;
          }
        });
        renderer.render(scene, camera);
      };
      anim();
    }

    // .ai Neural Net
    const canvasAi = divisionCanvases[1].current;
    if (canvasAi) {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, canvasAi.clientWidth / canvasAi.clientHeight, 0.1, 100);
      camera.position.z = 18;
      const renderer = new THREE.WebGLRenderer({ canvas: canvasAi, antialias: true, alpha: true });
      renderer.setSize(canvasAi.clientWidth, canvasAi.clientHeight);

      const nodesCount = 15;
      const nodeGeo = new THREE.SphereGeometry(0.35, 12, 12);
      const nodeMat = new THREE.MeshBasicMaterial({ color: 0xc4a08d });
      const meshes: THREE.Mesh[] = [];
      for (let i = 0; i < nodesCount; i++) {
        const mesh = new THREE.Mesh(nodeGeo, nodeMat);
        mesh.position.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
        scene.add(mesh);
        meshes.push(mesh);
      }

      const lineMaterial = new THREE.LineBasicMaterial({ color: 0xa38772, transparent: true, opacity: 0.35 });
      const points: THREE.Vector3[] = [];
      meshes.forEach((m) => points.push(m.position));
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const networkLines = new THREE.Line(lineGeo, lineMaterial);
      scene.add(networkLines);

      let frameId: number;
      const anim = () => {
        frameId = requestAnimationFrame(anim);
        meshes.forEach((m, idx) => {
          m.position.y += Math.sin(Date.now() * 0.0015 + idx) * 0.006;
          m.position.x += Math.cos(Date.now() * 0.001 + idx) * 0.004;
        });
        const newPts: THREE.Vector3[] = [];
        meshes.forEach((m) => newPts.push(m.position));
        lineGeo.setFromPoints(newPts);
        renderer.render(scene, camera);
      };
      anim();
    }

    // .org Classroom screen
    const canvasOrg = divisionCanvases[2].current;
    if (canvasOrg) {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, canvasOrg.clientWidth / canvasOrg.clientHeight, 0.1, 100);
      camera.position.z = 20;
      const renderer = new THREE.WebGLRenderer({ canvas: canvasOrg, antialias: true, alpha: true });
      renderer.setSize(canvasOrg.clientWidth, canvasOrg.clientHeight);

      const ringGeo = new THREE.TorusGeometry(3.5, 0.4, 8, 36);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x7c5c3b, wireframe: true });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      scene.add(ring);

      const labGeo = new THREE.SphereGeometry(1.5, 12, 12);
      const labMat = new THREE.MeshBasicMaterial({ color: 0xc4a08d, wireframe: true });
      const centerSphere = new THREE.Mesh(labGeo, labMat);
      scene.add(centerSphere);

      let frameId: number;
      const anim = () => {
        frameId = requestAnimationFrame(anim);
        ring.rotation.y += 0.012;
        ring.rotation.x += 0.006;
        centerSphere.rotation.y -= 0.008;
        renderer.render(scene, camera);
      };
      anim();
    }
  }, [isLoaded]);

  // 7. Dynamic Laptop Lid opening in main layout
  useEffect(() => {
    if (!laptopCanvasRef.current || !isLoaded) return;

    const canvas = laptopCanvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
    camera.position.set(0, 4.5, 18);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);

    const light = new THREE.DirectionalLight(0xffffff, 1.4);
    light.position.set(0, 10, 10);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const laptopGroup = new THREE.Group();
    scene.add(laptopGroup);

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xd8c7b1,
      roughness: 0.25,
      metalness: 0.8,
    });
    const keyboardBase = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 5.5), baseMat);
    keyboardBase.position.set(0, 0, 0);
    laptopGroup.add(keyboardBase);

    const screenHinge = new THREE.Group();
    screenHinge.position.set(0, 0.125, -2.75);
    laptopGroup.add(screenHinge);

    const screenLid = new THREE.Mesh(new THREE.BoxGeometry(8, 5.2, 0.18), baseMat);
    screenLid.position.set(0, 2.6, 0);
    screenHinge.add(screenLid);

    const screenDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 4.8),
      new THREE.MeshBasicMaterial({
        color: 0xc4a08d,
        wireframe: true,
        transparent: true,
        opacity: 0.8,
      })
    );
    screenDisplay.position.set(0, 2.6, 0.1);
    screenHinge.add(screenDisplay);

    screenHinge.rotation.x = -Math.PI;

    const laptopTl = gsap.timeline({
      scrollTrigger: {
        trigger: `.${styles.videoSection}`,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });
    laptopTl.to(screenHinge.rotation, {
      x: -Math.PI / 2,
      ease: "none",
    });

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      laptopGroup.rotation.y = Math.sin(Date.now() * 0.0004) * 0.45;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      scene.clear();
      renderer.dispose();
    };
  }, [isLoaded]);

  // 8. Dynamic 3D Card tilts & drop animations
  useEffect(() => {
    if (!isLoaded) return;
    const cards = document.querySelectorAll(`.${styles.programCard}, .${styles.galleryPanel}`);

    const handleTilt = (e: Event) => {
      const event = e as MouseEvent;
      const el = e.currentTarget as HTMLElement;
      const rect = el.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const px = (x / rect.width) - 0.5;
      const py = (y / rect.height) - 0.5;

      el.style.transform = `rotateX(${py * -18}deg) rotateY(${px * 18}deg) scale(1.03)`;
    };

    const handleReset = (e: Event) => {
      const el = e.currentTarget as HTMLElement;
      el.style.transform = "rotateX(0deg) rotateY(0deg) scale(1)";
    };

    cards.forEach((c) => {
      c.addEventListener("mousemove", handleTilt);
      c.addEventListener("mouseleave", handleReset);
    });

    const programCards = document.querySelectorAll(`.${styles.programCard}`);
    gsap.fromTo(
      programCards,
      { opacity: 0, y: -200, rotationX: 45, rotationY: 45 },
      {
        opacity: 1,
        y: 0,
        rotationX: 0,
        rotationY: 0,
        duration: 1.5,
        stagger: 0.2,
        ease: "power4.out",
        scrollTrigger: {
          trigger: `.${styles.programsSection}`,
          start: "top 70%",
        },
      }
    );

    return () => {
      cards.forEach((c) => {
        c.removeEventListener("mousemove", handleTilt);
        c.removeEventListener("mouseleave", handleReset);
      });
    };
  }, [isLoaded]);

  // Social Terminal Click trigger
  const triggerSocialPortal = (portalName: string, targetUrl: string) => {
    setActivePortal(portalName);
    const ring = document.getElementById("custom-cursor-ring");
    if (ring) {
      ring.style.transform = "translate(-50%, -50%) scale(15)";
      ring.style.backgroundColor = "rgba(196, 160, 141, 0.9)"; // Matches Sand Pink
    }

    setTimeout(() => {
      window.open(targetUrl, "_blank");
      setActivePortal(null);
      if (ring) {
        ring.style.transform = "translate(-50%, -50%) scale(1)";
        ring.style.backgroundColor = "transparent";
      }
    }, 1500);
  };

  return (
    <div className={styles.pageWrapper}>
      {errorLog && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, background: "rgba(220, 38, 38, 0.95)", color: "white", padding: "16px", zIndex: 99999, fontFamily: "monospace", whiteSpace: "pre-wrap", fontSize: "14px", lineHeight: "1.5", borderBottom: "3px solid #7f1d1d", maxHeight: "40vh", overflowY: "auto" }}>
          <strong>[Runtime Error]</strong>
          <pre style={{ margin: "8px 0 0 0", fontSize: "12px" }}>{errorLog}</pre>
        </div>
      )}
      {/* Immersive background WebGL Canvas */}
      <div className={styles.backgroundCanvasContainer}>
        <canvas ref={mainCanvasRef} className={styles.backgroundCanvas} />
      </div>

      {/* Social portals overlays */}
      <div className={`${styles.portalOverlay} ${activePortal ? styles.portalOverlayActive : ""}`}>
        <div className={styles.portalText}>
          {activePortal === "X" && "Initializing Particle Blast Transition..."}
          {activePortal === "Instagram" && "Opening Portal Gate..."}
          {activePortal === "LinkedIn" && "Building Connection Grid Nodes..."}
        </div>
      </div>

      {/* 1. Cinematic Apple-Launch-Style 3D MacBook Preloader */}
      {!isLoaded && (
        <div className={styles.preloader}>
          <canvas ref={preloaderCanvasRef} className={styles.preloaderCanvas} />
          <button onClick={skipIntro} className={styles.skipButton}>
            Skip Intro
          </button>
        </div>
      )}

      {/* 2. Glassmorphic Navigation Bar */}
      {isLoaded && (
        <>
          <nav className={`${styles.navbar} ${scrolled ? styles.navbarScrolled : ""} glass`}>
            <div className={styles.logo}>SEMIKOLEN</div>
            <div className={styles.navLinks}>
              <a href="#about" className={styles.navLink}>About</a>
              <a href="#divisions" className={styles.navLink}>Subsidiaries</a>
              <a href="#programs" className={styles.navLink}>Programs</a>
              <a href="#gallery" className={styles.navLink}>Gallery</a>
              <a href="#videos" className={styles.navLink}>Media</a>
              <a href="#connect" className={styles.navLink}>Connect</a>
            </div>
            <button className={styles.mobileToggle}>☰</button>
          </nav>

          {/* 3. Hero Section */}
          <section className={styles.hero}>
            <div className={styles.heroLeft}>
              <div className={styles.heroContent}>
                <div className={styles.heroTitleContainer}>
                  <h1 className={styles.heroTitle}>
                    BUILDING THE FUTURE OF<br /><span>TECHNOLOGY EDUCATION</span>
                  </h1>
                </div>
                <div className={styles.heroSubtitleContainer}>
                  <p className={styles.heroSubtitle}>
                    Software Engineering • Artificial Intelligence • Internships • Innovation
                  </p>
                </div>
                <div className={styles.ctaGroup}>
                  <a href="#programs" className={`${styles.ctaButton} ${styles.primaryCta}`}>
                    Explore Programs
                  </a>
                  <a href="#connect" className={`${styles.ctaButton} ${styles.secondaryCta}`}>
                    Enter Terminals
                  </a>
                </div>
              </div>
            </div>

            <div className={styles.heroRight}>
              <HeroScene theme={theme} setTheme={setTheme} />
            </div>

            {/* Hover Card Overlay for 3D Innovation City */}
            <div className={`${styles.hoverCard} ${hoveredBuilding ? styles.hoverCardActive : ""}`}>
              {hoveredBuilding === "io" && (
                <>
                  <div className={styles.hoverCardBadge}>SEMIKOLEN.IO</div>
                  <h4 className={styles.hoverCardTitle}>Software Engineering</h4>
                  <p className={styles.hoverCardDesc}>
                    Our core software powerhouse. Designing high-performance distributed systems, optimized cloud databases, and clean scalable API architectures.
                  </p>
                </>
              )}
              {hoveredBuilding === "ai" && (
                <>
                  <div className={styles.hoverCardBadge}>SEMIKOLEN.AI</div>
                  <h4 className={styles.hoverCardTitle}>Artificial Intelligence</h4>
                  <p className={styles.hoverCardDesc}>
                    Pioneering neural logic models, predictive search, and agentic workflows to transform raw information into automated intelligence.
                  </p>
                </>
              )}
              {hoveredBuilding === "org" && (
                <>
                  <div className={styles.hoverCardBadge}>SEMIKOLEN.ORG</div>
                  <h4 className={styles.hoverCardTitle}>Training & Internships</h4>
                  <p className={styles.hoverCardDesc}>
                    Empowering the next generation of developers. Providing hands-on technology labs, mentored sandboxes, and industrial engineering experience.
                  </p>
                </>
              )}
              {hoveredBuilding === "hub" && (
                <>
                  <div className={styles.hoverCardBadge}>Ecosystem Core</div>
                  <h4 className={styles.hoverCardTitle}>Innovation Hub</h4>
                  <p className={styles.hoverCardDesc}>
                    Our R&D incubator. Prototyping physical robotics nodes, embedded IoT microcontrollers, and custom telemetry systems.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* 4. About Section */}
          <section id="about" className={styles.aboutSection}>
            <div className="section-container">
              <div className={styles.aboutGrid}>
                <div>
                  <div className={styles.aboutLabel}>Establishment</div>
                  <h2 className={styles.aboutHeading}>2013</h2>
                </div>
                <div>
                  <div className={styles.aboutLabel} style={{ marginBottom: "15px" }}>Philosophy</div>
                  <p className={styles.aboutBody} style={{ marginBottom: "20px", fontWeight: "700" }}>
                    ABOUT SEMIKOLEN
                  </p>
                  <p className={styles.aboutBody} style={{ marginBottom: "15px" }}>
                    At Semikolen, we are at the forefront of innovation in the realm of software engineering.
                  </p>
                  <p className={styles.aboutBody} style={{ marginBottom: "15px" }}>
                    We house a diverse portfolio of subsidiaries, each specializing in unique aspects of technology.
                  </p>
                  <p className={styles.aboutBody}>
                    We can help you navigate the ever-evolving landscape with our diverse expertise and innovative solutions.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 5. Subsidiaries */}
          <section id="divisions" className="perspective-stage">
            {/* IO */}
            <div className={styles.divisionSection}>
              <div className="section-container">
                <div className={styles.divisionContent}>
                  <div className={styles.divisionVisualBox}>
                    <canvas ref={divisionCanvases[0]} className={styles.divisionCanvas} />
                  </div>
                  <div className={styles.divisionMeta}>
                    <div className={styles.aboutLabel}>Pillar I</div>
                    <h2 className={styles.divisionTitle}>SemiKolen<span>.io</span></h2>
                    <p className={styles.divisionText}>
                      SemiKolen.io is our dedicated software engineering company, where we harness the power of code to create cutting-edge solutions. We build highly scalable cloud systems, custom databases, and high-speed web architectures.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* AI */}
            <div className={styles.divisionSection}>
              <div className="section-container">
                <div className={styles.divisionContent}>
                  <div className={styles.divisionVisualBox}>
                    <canvas ref={divisionCanvases[1]} className={styles.divisionCanvas} />
                  </div>
                  <div className={styles.divisionMeta}>
                    <div className={styles.aboutLabel}>Pillar II</div>
                    <h2 className={styles.divisionTitle}>SemiKolen<span>.ai</span></h2>
                    <p className={styles.divisionText}>
                      SemiKolen.ai pioneers advancements in machine learning, natural language processing, and data analytics. We integrate neural logic networks and deep-learning protocols to turn raw data into strategic business assets.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ORG */}
            <div className={styles.divisionSection}>
              <div className="section-container">
                <div className={styles.divisionContent}>
                  <div className={styles.divisionVisualBox}>
                    <canvas ref={divisionCanvases[2]} className={styles.divisionCanvas} />
                  </div>
                  <div className={styles.divisionMeta}>
                    <div className={styles.aboutLabel}>Pillar III</div>
                    <h2 className={styles.divisionTitle}>SemiKolen<span>.org</span></h2>
                    <p className={styles.divisionText}>
                      SemiKolen.org serves as our training institute where we nurture talent and provide hands-on learning experiences. We host specialized code workshops, robotic camps, and offer free digital education to empower global tech communities.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. Programs Section */}
          <section id="programs" className={styles.programsSection}>
            <div className="section-container">
              <div className={styles.programsIntro}>
                <div className={styles.aboutLabel}>Curriculum</div>
                <h2 className={styles.aboutHeading}>Industrial Learning Frameworks</h2>
                <p style={{ color: "var(--text-secondary)", marginTop: "12px" }}>
                  These cards assemble dynamically on scroll from the top, forming an interactive grid.
                </p>
              </div>

              <div className={styles.triangularGrid}>
                <div className={`${styles.programCard} ${styles.card1}`}>
                  <div className={styles.programCardInner}>
                    <div className={styles.programIcon}>🎓</div>
                    <h3 className={styles.programName}>Internships</h3>
                    <p className={styles.programDesc}>
                      Mentored by senior development engineers. Build real products and secure certificates.
                    </p>
                  </div>
                </div>

                <div className={`${styles.programCard} ${styles.card2}`}>
                  <div className={styles.programCardInner}>
                    <div className={styles.programIcon}>📚</div>
                    <h3 className={styles.programName}>Courses</h3>
                    <p className={styles.programDesc}>
                      Deep dive into Full-Stack Node.js, Python analytics, and deep learning algorithms.
                    </p>
                  </div>
                </div>

                <div className={`${styles.programCard} ${styles.card3}`}>
                  <div className={styles.programCardInner}>
                    <div className={styles.programIcon}>⚙️</div>
                    <h3 className={styles.programName}>Projects</h3>
                    <p className={styles.programDesc}>
                      Work inside sandbox repositories to deploy high-load distributed architectures.
                    </p>
                  </div>
                </div>

                <div className={`${styles.programCard} ${styles.card4}`}>
                  <div className={styles.programCardInner}>
                    <div className={styles.programIcon}>💻</div>
                    <h3 className={styles.programName}>Web Development</h3>
                    <p className={styles.programDesc}>
                      Engineering next-gen user interfaces utilizing responsive CSS animations, custom canvas overlays, and optimized state engines.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 7. Gallery */}
          <section id="gallery" className={styles.gallerySection}>
            <div className="section-container">
              <div className={styles.programsIntro}>
                <div className={styles.aboutLabel}>Moments</div>
                <h2 className={styles.aboutHeading}>Innovation Ecosystem Gallery</h2>
              </div>

              <div className={styles.galleryGrid}>
                <div className={styles.galleryPanel}>
                  <img className={styles.galleryImage} src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop" alt="Coding" />
                  <div className={styles.galleryOverlay}>
                    <div className={styles.galleryTitle}>Coding Workshops</div>
                    <div className={styles.gallerySub}>Tech Labs</div>
                  </div>
                </div>

                <div className={styles.galleryPanel}>
                  <img className={styles.galleryImage} src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&auto=format&fit=crop" alt="Students" />
                  <div className={styles.galleryOverlay}>
                    <div className={styles.galleryTitle}>Students Learning</div>
                    <div className={styles.gallerySub}>Education</div>
                  </div>
                </div>

                <div className={`${styles.galleryPanel} ${styles.galleryPanelLarge}`}>
                  <img className={styles.galleryImage} src="https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop" alt="Robotics" />
                  <div className={styles.galleryOverlay}>
                    <div className={styles.galleryTitle}>Robotics Prototyping</div>
                    <div className={styles.gallerySub}>IoT Lab</div>
                  </div>
                </div>

                <div className={`${styles.galleryPanel} ${styles.galleryPanelLarge}`}>
                  <img className={styles.galleryImage} src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop" alt="Collaboration" />
                  <div className={styles.galleryOverlay}>
                    <div className={styles.galleryTitle}>Team Collaboration</div>
                    <div className={styles.gallerySub}>Development</div>
                  </div>
                </div>

                <div className={styles.galleryPanel}>
                  <img className={styles.galleryImage} src="https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=600&auto=format&fit=crop" alt="Training" />
                  <div className={styles.galleryOverlay}>
                    <div className={styles.galleryTitle}>Technology Training</div>
                    <div className={styles.gallerySub}>Subsidiaries</div>
                  </div>
                </div>

                <div className={styles.galleryPanel}>
                  <img className={styles.galleryImage} src="https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=600&auto=format&fit=crop" alt="Innovation" />
                  <div className={styles.galleryOverlay}>
                    <div className={styles.galleryTitle}>Innovation Labs</div>
                    <div className={styles.gallerySub}>Research</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 8. Video Section: 3D Laptop screen opening */}
          <section id="videos" className={styles.videoSection}>
            <div className="section-container">
              <div className={styles.programsIntro}>
                <div className={styles.aboutLabel}>Demos</div>
                <h2 className={styles.aboutHeading}>Cinematic Program Media</h2>
                <p style={{ color: "var(--text-secondary)", marginTop: "12px" }}>
                  Scroll to open the 3D terminal screen.
                </p>
              </div>

              <div className={styles.videoSectionContent}>
                <div className={styles.laptopContainer}>
                  <canvas ref={laptopCanvasRef} className={styles.laptopCanvas} />
                </div>

                <div className={styles.laptopInfoGrid}>
                  <div className={styles.laptopInfoCard}>
                    <h3 className={styles.laptopInfoTitle}>Internship Experience</h3>
                    <p className={styles.laptopInfoDesc}>
                      A deep-dive video documenting how students assemble, debug, and push live tech stacks to cloud nodes under production cycles.
                    </p>
                    <video
                      style={{ width: "100%", borderRadius: "12px", marginTop: "15px" }}
                      controls
                      playsInline
                      src="https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-his-computer-34285-large.mp4"
                    />
                  </div>

                  <div className={styles.laptopInfoCard}>
                    <h3 className={styles.laptopInfoTitle}>Technology Training Program</h3>
                    <p className={styles.laptopInfoDesc}>
                      Explore the curriculum behind our robotics IoT prototyping, node scripting, and ML model training labs.
                    </p>
                    <video
                      style={{ width: "100%", borderRadius: "12px", marginTop: "15px" }}
                      controls
                      playsInline
                      src="https://assets.mixkit.co/videos/preview/mixkit-code-programming-on-a-computer-screen-22013-large.mp4"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 9. Social Experience */}
          <section id="connect" className={styles.socialSection}>
            <div className="section-container">
              <div className={styles.programsIntro}>
                <div className={styles.aboutLabel}>Terminals</div>
                <h2 className={styles.aboutHeading}>Enter the Communication Portals</h2>
              </div>

              <div className={styles.socialGrid}>
                <button
                  onClick={() => triggerSocialPortal("Instagram", "https://www.instagram.com/semikolen_/")}
                  className={styles.terminalButton}
                >
                  [ INSTAGRAM PORTAL ]
                </button>

                <button
                  onClick={() => triggerSocialPortal("LinkedIn", "https://www.linkedin.com/company/semikolen-finishing-school/")}
                  className={styles.terminalButton}
                >
                  [ LINKEDIN GRID ]
                </button>

                <button
                  onClick={() => triggerSocialPortal("X", "https://x.com")}
                  className={styles.terminalButton}
                >
                  [ X BLAST ]
                </button>
              </div>
            </div>
          </section>

          {/* 10. Why Choose Semikolen storytelling */}
          <section className={styles.whySection}>
            <div className="section-container">
              <div className={styles.whyHeader}>
                <div className={styles.aboutLabel}>Mission Thesis</div>
                <h2 className={styles.whyHeadline}>
                  LET'S START<br />CRAFTING<br /><span>TOGETHER.</span>
                </h2>
              </div>

              <div className={styles.storytellingGrid}>
                <div className={styles.storyCard}>
                  <div className={styles.storyNum}>01 // SYSTEMS</div>
                  <h3 className={styles.storyTitle}>Expertise</h3>
                  <p className={styles.storyDesc}>
                    Decades of combined experience in software engineering, AI algorithms, and digital education models.
                  </p>
                </div>

                <div className={styles.storyCard}>
                  <div className={styles.storyNum}>02 // FUTURES</div>
                  <h3 className={styles.storyTitle}>Innovation</h3>
                  <p className={styles.storyDesc}>
                    We stay ahead of the curve by aggressively adopting, training, and building inside emerging Web3 and ML technologies.
                  </p>
                </div>

                <div className={styles.storyCard}>
                  <div className={styles.storyNum}>03 // CONTEXT</div>
                  <h3 className={styles.storyTitle}>Community</h3>
                  <p className={styles.storyDesc}>
                    A deep commitment to open-source collaboration, student growth, and continuous lifelong technical learning.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 11. Final Convergence Section */}
          <section className={styles.finalSection}>
            <div className="section-container">
              <div className={styles.finalContent}>
                <h2 className={styles.finalTitle}>
                  ARE YOU READY TO EMBARK ON A<br /><span>JOURNEY WITH US?</span>
                </h2>
                <p className={styles.aboutBody} style={{ marginBottom: "40px" }}>
                  Our tech constellation is fully aligned. Step forward into the core engineering team.
                </p>
                <a
                  href="mailto:info@semikolen.com"
                  className={`${styles.ctaButton} ${styles.primaryCta}`}
                  style={{ display: "inline-block" }}
                >
                  Contact Engineering
                </a>
              </div>
            </div>
          </section>

          {/* 12. Footer */}
          <footer className={styles.footer}>
            <div className="section-container">
              <div className={styles.footerGrid}>
                <div className={styles.footerBrand}>
                  <div className={styles.footerBrandLogo}>SEMIKOLEN</div>
                  <p className={styles.footerBrandText}>
                    Fusing high-performance software systems with community educational programs since 2013.
                  </p>
                </div>
                <div>
                  <div className={styles.footerLinksTitle}>Company</div>
                  <ul className={styles.footerLinks}>
                    <li className={styles.footerLink}><a href="#about">About</a></li>
                    <li className={styles.footerLink}><a href="#divisions">Subsidiaries</a></li>
                    <li className={styles.footerLink}><a href="#programs">Programs</a></li>
                  </ul>
                </div>
                <div>
                  <div className={styles.footerLinksTitle}>Social Terminals</div>
                  <ul className={styles.footerLinks}>
                    <li className={styles.footerLink}>
                      <a href="https://www.instagram.com/semikolen_/" target="_blank" rel="noopener noreferrer">Instagram</a>
                    </li>
                    <li className={styles.footerLink}>
                      <a href="https://www.linkedin.com/company/semikolen-finishing-school/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                    </li>
                    <li className={styles.footerLink}>
                      <a href="https://x.com" target="_blank" rel="noopener noreferrer">X / Twitter</a>
                    </li>
                  </ul>
                </div>
              </div>
              <div className={styles.footerBottom}>
                <p className={styles.footerBottomText}>
                  &copy; {new Date().getFullYear()} Semikolen. Awwwards Portfolio Showcase.
                </p>
                <p className={styles.footerBottomText}>
                  Engineered by Antigravity AI using React, Three.js, GSAP and Lenis.
                </p>
              </div>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
