"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import styles from "./page.module.css";
import dynamic from "next/dynamic";
import { BackgroundManager } from "./components/BackgroundManager";
import ContactSection from "./components/ContactSection";

// Dynamically import WebGL Engine and HUD Overlay client-side only
const SemikolenEngine = dynamic(() => import("./components/SemikolenEngine"), {
  ssr: false,
});

const SemikolenOverlay = dynamic(() => import("./components/SemikolenOverlay"), {
  ssr: false,
});

// Register ScrollTrigger client-side
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface CourseDetail {
  name: string;
  tag: string;
  desc: string;
  skills: string[];
  careers: string[];
}

const COURSES_DATA: Record<string, CourseDetail> = {
  "AI": {
    name: "AI",
    tag: "NEURAL INTELLIGENCE",
    desc: "Master artificial neural networks, deep learning models, natural language processing, computer vision, and cognitive computing concepts.",
    skills: ["Neural Networks", "Deep Learning (PyTorch)", "Natural Language Processing", "Computer Vision", "Cognitive Core Systems"],
    careers: ["AI Engineer", "Machine Learning Specialist", "Research Scientist"]
  },
  "KIDS CODING": {
    name: "KIDS CODING",
    tag: "FOUNDATIONS & LOGIC",
    desc: "Introduce computational thinking, algorithm basics, and creative game building in a fun, gamified modular interactive interface.",
    skills: ["Visual Blocks Programming", "Logic Gates Basics", "Game Design Mechanics", "Interactive Storytelling"],
    careers: ["Junior Creator", "Future Tech Explorer", "Logic Champion"]
  },
  "SOFTWARE AUTOMATION": {
    name: "SOFTWARE AUTOMATION",
    tag: "SYSTEM PIPELINES",
    desc: "Construct robust automated scripts, robotic process automation loops, and continuous testing pipelines to scale system efficiency.",
    skills: ["Selenium & Playwright", "Bash Scripting", "Docker Containers", "RPA Pipelines"],
    careers: ["Automation Engineer", "QA Tech Lead", "DevOps Engineer"]
  },
  "DIGITAL MARKETING": {
    name: "DIGITAL MARKETING",
    tag: "TELEMETRY & DEMAND",
    desc: "Leverage advanced analytics, search engines, ad campaign architectures, and user behaviour telemetry to scale digital presence.",
    skills: ["SEO Architecture", "Telemetry Analytics", "Ad Bidding Systems", "Conversion funnels"],
    careers: ["Growth Hacker", "SEO Architect", "Marketing Analytics Director"]
  },
  "MEAN": {
    name: "MEAN",
    tag: "FULL-STACK DEVELOPMENT",
    desc: "Construct highly scalable javascript applications using Mongo, Express, Angular, and Node.js for modern cloud infrastructures.",
    skills: ["MongoDB Architectures", "Express API Servers", "Angular Component Grids", "Node.js Event Loops"],
    careers: ["Full-Stack Developer", "Backend Engineer", "Angular Architect"]
  },
  "DEVOPS": {
    name: "DEVOPS",
    tag: "INFRASTRUCTURE ENGINEERING",
    desc: "Orchestrate high-availability cloud infrastructure using Kubernetes container grids, cloud providers, and configuration networks.",
    skills: ["Kubernetes Clusters", "Infrastructure as Code (Terraform)", "Dockerization", "Cloud Telemetry (Grafana)"],
    careers: ["DevOps Infrastructure Lead", "Site Reliability Engineer", "Systems Architect"]
  },
  "PROMPT ENGINEERING": {
    name: "PROMPT ENGINEERING",
    tag: "LLM ORCHESTRATION",
    desc: "Optimize Large Language Models via structured contextual formatting, chain-of-thought orchestration, and semantic vector database embeddings.",
    skills: ["Few-Shot Formatting", "Chain-of-Thought", "Retrieval-Augmented Generation (RAG)", "Vector Databases"],
    careers: ["Prompt Engineer", "AI Interaction Designer", "LLM Solution Architect"]
  },
  "REACT NATIVE": {
    name: "REACT NATIVE",
    tag: "HYBRID ECOSYSTEMS",
    desc: "Build native Android and iOS mobile platforms sharing a single codebase, exploiting native hardware acceleration and module grids.",
    skills: ["Native Bridges", "Animated UI Layouts", "State Management (Redux)", "App Store Deployments"],
    careers: ["Mobile App Developer", "iOS/Android Engineer", "React Architect"]
  },
  "UI/UX": {
    name: "UI/UX",
    tag: "DESIGN HOLOGRAMS",
    desc: "Formulate breathtaking, intuitive visual design languages, wireframe grids, harmonized palettes, micro-animations, and interface physics.",
    skills: ["Grid Systems & Typography", "Micro-Interactions Design", "Design Tokens System", "Futuristic UI Mockups"],
    careers: ["Product Designer", "UI/UX Developer", "Design System Architect"]
  },
  "SOFTWARE TESTING": {
    name: "SOFTWARE TESTING",
    tag: "DIAGNOSTIC TELEMETRY",
    desc: "Diagnose application integrity using automated test suites, regression telemetry, load limits simulation, and code coverage assertions.",
    skills: ["Unit & Integration Suites", "Load & Stress Diagnostics", "CI/CD Coverage telemetry", "Error boundary verification"],
    careers: ["Software Development Engineer in Test (SDET)", "QA Architect"]
  },
  "WEB DESIGNING": {
    name: "WEB DESIGNING",
    tag: "AESTHETICS & INTERFACE",
    desc: "Craft bespoke client-side visual layouts featuring custom typography grids, elegant animations, smooth transitions, and responsive structures.",
    skills: ["HTML5 semantic grids", "CSS custom properties", "GSAP ScrollTrigger layouts", "Aesthetic styling systems"],
    careers: ["Frontend Web Developer", "Creative Interaction Engineer"]
  }
};

const PROJECTS_LIST = [
  {
    name: "KENYA PLATFORM",
    tag: "GOVERNMENT TELEMETRY",
    desc: "A high-performance government telemetry portal orchestrating real-time database feeds, geospatial map integrations, and administrative monitoring dashboards for civic infrastructure tracking.",
    url: "https://github.com",
    img: "/image/8nt7gHCUl1WHFY9fK2OGagktandiiIBnmwskzlFb88uMrefTJJVU1DjEDGN_9UA48LM1lkDr3bwHCzWbmcf-W1BLD42x1E5y97gl74bLJKL_ZnqpYu-uCmol3rw5EyF0cn2bqOHnjGBd7TPmLwxw0G_msuYyRbhhfIvWFltV_KnUGPAZxVogX9Ygg0kL2xXd.jpg",
    meta: "LAT: 1.2921 S / LON: 36.8219 E | DB SYNC: OK | FEED: LIVE"
  },
  {
    name: "SUPRABHAADAM PORTAL",
    tag: "REAL-TIME PUBLISHING",
    desc: "A massive, real-time news publishing engine capable of serving millions of concurrent requests. Built with high-efficiency edge caching, custom content management nodes, and instant telemetry alerts.",
    url: "https://github.com",
    img: "/image/G5OX51EENn6qUPKPsSqiO4_W3XZ6korFQ9mumE5r2r4dw70E2FqECJ1QXE9N0C-xe1OeYcqshG4YFAPO7y4x6ae1L1yjL2ZfD8U8PsRxcGRvRBGYk0N4jPTc4bY48RM90N0PMfH_N5MbmnpKjiGjFmfUdLocJJFj0TZQadQIrmGzvo_Wd1r4ybxe9qioPBwE.jpg",
    meta: "EDGE NODES: 24/24 | CACHE HIT: 98.4% | SECURE PROTOCOL"
  },
  {
    name: "MARS EXPLORER HUD",
    tag: "ROBOTICS INTERFACE",
    desc: "An interactive, WebGL-based control hud and telemetry dashboard for planetary rovers. Employs real-time vector graphs, dynamic coordinates orientation, and latency-compensated signal feedback systems.",
    url: "https://github.com",
    img: "/image/JxA1z2vqABim2FDQQHQYJbHks579c5at7C0G1OBwT52-OJ0lF1asrmRhlvhgWswYv0TtS3D2y6bzPJZ0NYCy_r7tIe0k00kc-apNEGTmNE61zw9ECWOJ1YmLCprEapaLAKV87D-LsKEbH-xhw7JoaWpn_PPxH-K2ReO4nq6kdsj2RPV1zNpggv353fi7XyxO.jpg",
    meta: "SOL 431 | YAW: 12.4 | PITCH: -2.1 | RTT: 1240s | CAM: ON"
  },
  {
    name: "NEURAL NETWORK DESIGNER",
    tag: "AI PIPELINE VISUALIZER",
    desc: "An advanced drag-and-drop neural network builder. Design custom PyTorch layers, specify activation functions, compile architecture, and observe backpropagation training updates in real-time.",
    url: "https://github.com",
    img: "/image/download (1).jpg",
    meta: "EPOCH: 412 | LR: 0.001 | LOSS: 0.0415 | CUDA: ACTIVE"
  },
  {
    name: "CLOUD ORCHESTRATOR",
    tag: "KUBERNETES GRID TELEMETRY",
    desc: "A cluster telemetry dashboard visualization showing active pod groups, CPU/memory thresholds, virtual networking bridges, and automated service replicas across multi-cloud regions.",
    url: "https://github.com",
    img: "/image/download (2).jpg",
    meta: "REGION: US-EAST | ACTIVE PODS: 142 | REPLICA: AUTO"
  },
  {
    name: "QUANTUM VECTOR LAB",
    tag: "HIGH-DIMENSIONAL SPACE",
    desc: "An analytical dashboard projecting word and document embeddings in 3D vector space. Performs instant cosine similarity matching and cluster grouping for LLM contextual models.",
    url: "https://github.com",
    img: "/image/download (3).jpg",
    meta: "DIMENSIONS: 1536 | CLUSTERS: 12 | DISTANCE: COSINE"
  },
  {
    name: "HEURISTIC COMPILER",
    tag: "OPTIMIZED AST EXPLORER",
    desc: "A developer tool illustrating compiler AST transformations, static syntax parsing optimization nodes, token analysis loops, and assembly instruction mappings for web assembly backends.",
    url: "https://github.com",
    img: "/image/download (4).jpg",
    meta: "PARSE TIME: 14ms | AST DEPTH: 24 | SYSTEM: WASM"
  },
  {
    name: "BLOCKCHAIN DOCK",
    tag: "STATE MACHINE VIEWER",
    desc: "A real-time validator inspector for distributed consensus networks. Visually maps blocks creation, transaction pools mempools, smart contract gas usage, and peer nodes validation cycles.",
    url: "https://github.com",
    img: "/image/download (5).jpg",
    meta: "GAS PRICE: 32 GWEI | BLOCK: #1892102 | PEERS: 98"
  },
  {
    name: "BIOMETRIC ANALYZER",
    tag: "HIGH-THROUGHPUT CLASSIFIER",
    desc: "A machine learning diagnosis utility processing high-throughput physiological sensors streams, noise filtering, feature map extraction, and probabilistic categorization.",
    url: "https://github.com",
    img: "/image/download (6).jpg",
    meta: "SAMPLE RATE: 1000Hz | FILTER: BANDPASS | ACCURACY: 99.1%"
  },
  {
    name: "CYBERNETIC FIREWALL",
    tag: "ANOMALY DETECTION SYSTEM",
    desc: "A network threat center visualizing active attack vectors, network traffic surges, signature comparisons database matches, and dynamic IP blocklist quarantine pools.",
    url: "https://github.com",
    img: "/image/download (7).jpg",
    meta: "IPS ACTIVE: 4520/s | THREAT LEVEL: MINIMAL | IDS: ACTIVE"
  },
  {
    name: "ROBOTIC COMPONENT SIM",
    tag: "ACTIVE KINEMATICS ENGINE",
    desc: "A physics-based robotics arm manipulator planner. Performs inverse kinematics path calculations, joint torque limits feedback, and collision mesh prediction curves.",
    url: "https://github.com",
    img: "/image/download.jpg",
    meta: "DOF: 6 | END EFFECTOR: GRIPPER | ERROR BOUND: 0.05mm"
  },
  {
    name: "KIDS CODE INTERACTIVE",
    tag: "VISUAL BLOCK PROGRAM ARENA",
    desc: "A custom gamified training sandbox teaching programming logic concepts using visual block cards. Builds computational thinking loops and conditional event states organically.",
    url: "https://github.com",
    img: "/image/download.png",
    meta: "STAGE: 4 | BLOCKS USED: 12 | SYSTEM STATE: RUNNING"
  },
  {
    name: "AEROSPACE METADATA GRID",
    tag: "REAL-TIME ORBIT TRACKING",
    desc: "An orbital trajectory vector planner tracking low-earth orbit satellite grids, signal latency propagation zones, Doppler effect offsets, and line-of-sight communication downlinks.",
    url: "https://github.com",
    img: "/image/images.jpg",
    meta: "SATELLITES: 240 | APOGEE: 550km | LINK STATE: ESTABLISHED"
  }
];

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [mountEngine, setMountEngine] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [errorLog, setErrorLog] = useState<string | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [socialBurst, setSocialBurst] = useState<{ platform: string; trigger: number } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [physicsActive, setPhysicsActive] = useState(false);
  
  const scrollRef = useRef<number>(0);
  const lenisRef = useRef<any>(null);

  // Scattered 3D Card Stack Showcase Calculations
  const isShowcaseRange = scrollProgress >= 0.65 && scrollProgress <= 0.80;
  let showcaseOpacity = 0;
  if (isShowcaseRange) {
    if (scrollProgress < 0.67) {
      showcaseOpacity = (scrollProgress - 0.65) / 0.02;
    } else if (scrollProgress > 0.78) {
      showcaseOpacity = (0.80 - scrollProgress) / 0.02;
    } else {
      showcaseOpacity = 1;
    }
  }

  const N = PROJECTS_LIST.length;
  const step = 0.15 / N;

  // Peel progress for each card computed outside JSX to avoid compiler issues
  const peelProgressList = PROJECTS_LIST.map((_, idx) => {
    const start = 0.65 + idx * step;
    return Math.min(1, Math.max(0, (scrollProgress - start) / step));
  });

  let activeProjectIdx = N - 1;
  for (let i = 0; i < N; i++) {
    if (peelProgressList[i] === 1) {
      // already peeled, check next
    } else {
      activeProjectIdx = i;
      break;
    }
  }

  const isShowcaseInteractive = showcaseOpacity > 0.1;

  // Magnetic 3D tilt and specular gloss pointer events handler
  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;
    
    // Tilt calculations (-10 to 10 deg)
    const rx = (py - 0.5) * -20;
    const ry = (px - 0.5) * 20;
    
    e.currentTarget.style.setProperty("--rx", `${rx}deg`);
    e.currentTarget.style.setProperty("--ry", `${ry}deg`);
    e.currentTarget.style.setProperty("--mx", `${px * 100}%`);
    e.currentTarget.style.setProperty("--my", `${py * 100}%`);
  };

  const handleCardMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
    e.currentTarget.style.setProperty("--mx", "50%");
    e.currentTarget.style.setProperty("--my", "50%");
  };

  const getCardStyle = (idx: number) => {
    // Organically scatter cards using deterministic formulas based on idx
    let baseRotateZ = ((idx * 7) % 9) - 4; // rotation between -4deg and +4deg
    let baseTranslateX = ((idx * 11) % 17) - 8; // translation X between -8px and +8px
    let baseTranslateY = ((idx * 13) % 15) - 7; // translation Y between -7px and +7px
    
    // Peel offset calculation based on its specific peel progress
    const peelProgress = peelProgressList[idx];
    let peelX = 0;
    let peelY = 0;
    let peelRotateZ = 0;
    let opacity = 1 - peelProgress;
    let zIndex = N - idx;
    
    // Determine slide off direction based on index parity (even slide left/up, odd slide right/down)
    if (idx === N - 1) {
      // Last card slides straight up
      peelX = 0;
      peelY = peelProgress * -150;
      peelRotateZ = 0;
    } else if (idx % 2 === 0) {
      peelX = peelProgress * -120; // percent of card width
      peelY = peelProgress * -120; // px
      peelRotateZ = peelProgress * -25;
    } else {
      peelX = peelProgress * 120; // percent of card width
      peelY = peelProgress * 120; // px
      peelRotateZ = peelProgress * 25;
    }

    const tx = `calc(${baseTranslateX}px + ${peelX}%)`;
    const ty = `calc(${baseTranslateY}px + ${peelY}px)`;
    const rz = `${baseRotateZ + peelRotateZ}deg`;
    
    const isCurrentlyActive = activeProjectIdx === idx;
    const rx = isCurrentlyActive ? 'var(--rx, 0deg)' : '0deg';
    const ry = isCurrentlyActive ? 'var(--ry, 0deg)' : '0deg';

    return {
      transform: `translate3d(${tx}, ${ty}, 0px) rotateX(${rx}) rotateY(${ry}) rotateZ(${rz})`,
      opacity,
      zIndex,
    };
  };

  // Sync state to root html element
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Sync isLoaded state to body class list for dynamic cursor hiding
  useEffect(() => {
    if (isLoaded) {
      document.body.classList.add("is-loaded");
    } else {
      document.body.classList.remove("is-loaded");
    }
  }, [isLoaded]);

  // Delay mounting of the main SemikolenEngine to let the preloader WebGL context fully dispose
  useEffect(() => {
    if (isLoaded) {
      const timer = setTimeout(() => {
        setMountEngine(true);
      }, 250);
      return () => clearTimeout(timer);
    } else {
      setMountEngine(false);
    }
  }, [isLoaded]);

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

  // References for WebGL Canvases
  const preloaderCanvasRef = useRef<HTMLCanvasElement | null>(null);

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

  // Hover listeners for links and interactive elements
  useEffect(() => {
    if (!isLoaded) return;

    const addHoverClass = () => document.body.classList.add("hovering-link");
    const removeHoverClass = () => document.body.classList.remove("hovering-link");

    const setupInteractiveHover = () => {
      const interactiveEls = document.querySelectorAll("a, button, [role='button'], .terminalBtn, .courseTag, [onClick]");
      interactiveEls.forEach((el) => {
        el.addEventListener("mouseenter", addHoverClass);
        el.addEventListener("mouseleave", removeHoverClass);
      });
    };
    setTimeout(setupInteractiveHover, 1000);

    return () => {
      const interactiveEls = document.querySelectorAll("a, button, [role='button'], .terminalBtn, .courseTag, [onClick]");
      interactiveEls.forEach((el) => {
        el.removeEventListener("mouseenter", addHoverClass);
        el.removeEventListener("mouseleave", removeHoverClass);
      });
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
    renderer.shadowMap.type = THREE.PCFShadowMap;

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

  // 5. Setup Scroll progress mapping to state and ref
  useEffect(() => {
    if (!isLoaded) return;

    const timer = setTimeout(() => {
      ScrollTrigger.create({
        trigger: `.${styles.editorialContent}`,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          scrollRef.current = self.progress;
          setScrollProgress(self.progress);
        },
      });
      ScrollTrigger.refresh();
    }, 200);

    return () => clearTimeout(timer);
  }, [isLoaded]);

  // Dynamic scrollTo handler using Lenis
  const scrollToProgress = (pct: number) => {
    if (lenisRef.current) {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      lenisRef.current.scrollTo(pct * scrollableHeight);
    } else {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({
        top: pct * scrollableHeight,
        behavior: "smooth",
      });
    }
  };

  const handleCourseSelect = (name: string) => {
    // No-op for selection overlay panel as per simplified redesign
  };

  return (
    <div className={styles.pageWrapper}>
      {errorLog && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, background: "rgba(220, 38, 38, 0.95)", color: "white", padding: "16px", zIndex: 99999, fontFamily: "monospace", whiteSpace: "pre-wrap", fontSize: "14px", lineHeight: "1.5", borderBottom: "3px solid #7f1d1d", maxHeight: "40vh", overflowY: "auto" }}>
          <strong>[Runtime Error]</strong>
          <pre style={{ margin: "8px 0 0 0", fontSize: "12px" }}>{errorLog}</pre>
        </div>
      )}

      {/* Immersive background WebGL Canvas — wrapped in BackgroundManager for stable rendering */}
      {mountEngine && (
        <BackgroundManager>
          <SemikolenEngine
            theme={theme}
            scrollRef={scrollRef}
            scrollProgress={scrollProgress}
            socialBurst={socialBurst}
            activeProject={0}
            onCourseSelect={handleCourseSelect}
            physicsActive={physicsActive}
            setPhysicsActive={setPhysicsActive}
          />
        </BackgroundManager>
      )}

      {/* Holographic HUD Overlay */}
      {isLoaded && (
        <SemikolenOverlay
          theme={theme}
          setTheme={setTheme}
          scrollProgress={scrollProgress}
          scrollToProgress={scrollToProgress}
        />
      )}

      {/* Split-Screen Parallax Sticky Project Showcase */}
      {isLoaded && (
        <div
          className={`${styles.splitShowcaseContainer} ${isShowcaseRange ? styles.splitShowcaseVisible : ""} ${isShowcaseInteractive ? styles.splitShowcaseInteractive : ""}`}
          style={{ opacity: showcaseOpacity }}
        >
          {/* Left Column: Project details */}
          <div className={styles.splitShowcaseLeft}>
            {PROJECTS_LIST.map((proj, idx) => {
              const isActive = activeProjectIdx === idx;
              return (
                <div
                  key={proj.name}
                  className={`${styles.projectDetailBlock} ${isActive ? styles.projectDetailActive : ""}`}
                >
                  <span className={styles.projectTag}>{proj.tag}</span>
                  <h2 className={styles.projectTitle}>{proj.name}</h2>
                  <p className={styles.projectDesc}>{proj.desc}</p>
                  <button
                    className={styles.projectCta}
                    onClick={() => window.open(proj.url, "_blank")}
                  >
                    [ EXPLORE REPOSITORY ]
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Column: Scattered 3D Card Stack */}
          <div className={styles.splitShowcaseRight}>
            <div className={styles.cardDeck}>
              {PROJECTS_LIST.map((proj, idx) => {
                const isCurrentlyActive = activeProjectIdx === idx;
                const cardStyle = getCardStyle(idx);
                return (
                  <div
                    key={proj.name}
                    className={`${styles.projectCard} ${isCurrentlyActive ? styles.cardActive : ""}`}
                    style={cardStyle}
                    onMouseMove={isCurrentlyActive ? handleCardMouseMove : undefined}
                    onMouseLeave={isCurrentlyActive ? handleCardMouseLeave : undefined}
                  >
                    <div className={styles.cardInner}>
                      <img
                        src={proj.img}
                        alt={proj.name}
                        className={styles.cardImg}
                      />
                      <div className={styles.cardGloss} />
                    </div>
                    <div className={styles.cardMetadata}>
                      <div className={styles.cardMetadataLeft}>
                        <span>{proj.name}</span>
                        <span>[v1.0.0]</span>
                      </div>
                      <div>{proj.meta}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Jenga Universal Click Collapse Overlay & Prompt */}
      {isLoaded && scrollProgress >= 0.50 && scrollProgress <= 0.65 && !physicsActive && (
        <div 
          className={styles.jengaPromptOverlay}
          onClick={() => setPhysicsActive(true)}
        >
          <div className={styles.jengaPromptText}>
            TOUCH ANYWHERE TO BEGIN
          </div>
        </div>
      )}

      {/* 1. Cinematic Apple-Launch-Style 3D MacBook Preloader */}
      <div className={`${styles.preloader} ${isLoaded ? styles.preloaderHidden : ""}`}>
        <canvas ref={preloaderCanvasRef} className={styles.preloaderCanvas} />
        {!isLoaded && (
          <button onClick={skipIntro} className={styles.skipButton}>
            Skip Intro
          </button>
        )}
      </div>



      {/* Spaced Editorial Text Content Overlay */}
      {isLoaded && (
        <div className={styles.editorialContent}>
          {/* Section 1: ABOUT (0.00 - 0.12) */}
          <section className={styles.editorialSection} style={{ position: "relative" }}>
            <div className={styles.heroGlowBackdrop} />
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>01</div>
              <div className={styles.metaLabel}>ABOUT SEMIKOLEN</div>
              <h1 className={styles.heroMainTitle}>
                <span className={styles.textLine}>INNOVATIVE</span>
                <span className={styles.textLine}>COLLABORATIVE</span>
                <span className={styles.textLine}>
                  SEMIKOLEN <span className={styles.sinceYear}>SINCE 2013</span>
                </span>
              </h1>
              <p className={styles.editorialParagraph}>
                At Semikolen, we are at the forefront of innovation in the realm of software engineering. We house a diverse portfolio of subsidiaries, each specializing in unique aspects of technology.
              </p>
              <p className={styles.editorialParagraph}>
                We can help you navigate the ever-evolving landscape with our diverse expertise and innovative solutions.
              </p>
              <div className={styles.scrollIndicator}>
                <span>SCROLL TO ENTER INDEX</span>
                <div className={styles.indicatorLine} />
              </div>
            </div>
          </section>

          {/* Section 2: SEMIKOLEN.IO (0.12 - 0.25) */}
          <section className={styles.editorialSection}>
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>02</div>
              <div className={styles.metaLabel}>SOFTWARE POWERHOUSE // PILLAR I</div>
              <h1 className={styles.massiveTitle}>SEMIKOLEN.IO</h1>
              <p className={styles.editorialParagraph}>
                Is our dedicated software engineering company, where we harness the power of code to create cutting-edge solutions. From bespoke applications to scalable software systems, SemiKolen.io is where the future is coded.
              </p>
            </div>
          </section>

          {/* Section 3: SEMIKOLEN.AI (0.25 - 0.38) */}
          <section className={styles.editorialSection}>
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>03</div>
              <div className={styles.metaLabel}>NEURAL INTELLIGENCE // PILLAR II</div>
              <h1 className={styles.massiveTitle}>SEMIKOLEN.AI</h1>
              <p className={styles.editorialParagraph}>
                Leveraging the potential of Artificial Intelligence, SemiKolen.ai pioneers advancements in machine learning, natural language processing, and data analytics. Our AI-driven solutions are designed to transform industries and redefine possibilities.
              </p>
            </div>
          </section>

          {/* Section 4: SEMIKOLEN.ORG (0.38 - 0.50) */}
          <section className={styles.editorialSection}>
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>04</div>
              <div className={styles.metaLabel}>DIGITAL EDUCATION // PILLAR III</div>
              <h1 className={styles.massiveTitle}>SEMIKOLEN.ORG</h1>
              <p className={styles.editorialParagraph}>
                Empowering the next generation of tech enthusiasts, SemiKolen.org serves as our training institute. Here, we nurture talent, providing hands-on learning experiences and industry-relevant education. We believe in shaping future leaders in the tech landscape.
              </p>
            </div>
          </section>

          {/* Section 5: REACTOR (0.50 - 0.65) */}
          <section className={styles.editorialSection}>
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>05</div>
              <div className={styles.metaLabel}>(COURSES)</div>
              <h1 className={styles.massiveTitle}>REACTOR</h1>
              <p className={styles.editorialParagraph}>
                AT SEMIKOLEN.ORG, OUR VISION IS TO BE A DRIVING FORCE IN THE TECHNOLOGICAL EVOLUTION. WE STRIVE TO PUSH BOUNDARIES, INSPIRE INNOVATION, AND CONTRIBUTE TO A FUTURE WHERE TECHNOLOGY ENHANCES LIVES.
              </p>
              <p className={styles.editorialParagraphSub}>
                [ HOVER AND CLICK THE GLOWING BLOCKS IN THE 3D JENGA TOWER TO EXPLORE AND COLLAPSE THE COURSE MODULES ]
              </p>
            </div>
          </section>

          {/* Section 6: PROJECTS (0.65 - 0.78) */}
          <section className={styles.editorialSection}>
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>06</div>
              <div className={styles.metaLabel}>PRODUCTION SANDBOXES // DEMOS</div>
              <h1 className={styles.massiveTitle}>LATEST PROJECTS</h1>
              <p className={styles.editorialParagraph}>
                Discover some of our latest professional projects and see for yourself what we can build on concrete systems.
              </p>
              <div className={styles.projectList}>
                <div className={styles.projectItem}>
                  <strong>KENYA PLATFORM</strong> — Comprehensive government telemetry portal.
                </div>
                <div className={styles.projectItem}>
                  <strong>SUPRABHAADAM PORTAL</strong> — High-scale real-time publishing dashboard.
                </div>
                <div className={styles.projectItem}>
                  <strong>MARS EXPLORER HUD</strong> — Interactive robotics navigation simulator.
                </div>
              </div>
            </div>
          </section>

          {/* Section 7: SYNAPSE (0.78 - 0.88) */}
          <section className={styles.editorialSection}>
            <div className={styles.sectionInner}>
              <div className={styles.massiveNumber}>07</div>
              <div className={styles.metaLabel}>MISSION THESIS // CORE VALUES</div>
              <h1 className={styles.massiveTitle}>CONVERGENCE</h1>
              <div className={styles.thesisGrid}>
                <div className={styles.thesisCard}>
                  <div className={styles.thesisNum}>01 // SYSTEMS</div>
                  <h3>Expertise</h3>
                  <p>Decades of combined experience in software engineering, AI algorithms, and digital education models.</p>
                </div>
                <div className={styles.thesisCard}>
                  <div className={styles.thesisNum}>02 // FUTURES</div>
                  <h3>Innovation</h3>
                  <p>We stay ahead of the curve by aggressively adopting, training, and building inside emerging Web3 and ML technologies.</p>
                </div>
                <div className={styles.thesisCard}>
                  <div className={styles.thesisNum}>03 // CONTEXT</div>
                  <h3>Community</h3>
                  <p>A deep commitment to open-source collaboration, student growth, and continuous lifelong technical learning.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 8: PORTAL (0.88 - 1.00) */}
          <ContactSection theme={theme} />

          {/* Footer inside editorial flow */}
          <footer className={styles.editorialFooter}>
            <div className={styles.footerInner}>
              <p>© {new Date().getFullYear()} Semikolen. Awwwards Portfolio Showcase.</p>
              <p>Engineered by Antigravity AI using React, Three.js, GSAP and Lenis.</p>
            </div>
          </footer>

          {/* Detail overlay removed for simplified product presentation */}
        </div>
      )}
    </div>
  );
}

