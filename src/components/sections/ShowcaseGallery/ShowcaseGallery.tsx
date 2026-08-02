"use client";

import { useEffect, useRef, useMemo, Suspense } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Image as DreiImage, Environment, Sparkles, RoundedBox } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { ShowcaseImage } from "@/data/showcaseImages";
import { useLenis } from "@/hooks/useLenis";
import styles from "./ShowcaseGallery.module.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// The core's outer radius — used directly by computeChainConfig further
// down, so the orbit radius never drifts out of sync with how large the
// core actually renders (no bounding-box math needed since it's a plain
// procedural sphere now, not a loaded asset of unknown dimensions).
const CORE_RADIUS = 2.2;
const CORE_PARTICLE_COUNT = 2200;
const CORE_PARTICLE_SHELL = 1.08; // particle shell sits just outside the faceted core surface
const CORE_THREAD_LENGTH = CORE_RADIUS * 3; // vertical thread extending above/below the core

// Glowing energy-conduit shader for the axis threads: brightest where the
// thread meets the core, fading to nothing at the far tip, with a slow
// shimmer and a magenta/teal color drift that echoes the core's rim lights.
const THREAD_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const THREAD_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uNear; // 1.0 if the core-facing end sits at uv.y == 0, else 0.0
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  void main() {
    float d = mix(1.0 - vUv.y, vUv.y, uNear); // 0 at the core end, 1 at the far tip
    float fade = pow(1.0 - clamp(d, 0.0, 1.0), 2.2);
    float shimmer = 0.65 + 0.35 * sin(d * 24.0 - uTime * 2.4);
    vec3 color = mix(uColorA, uColorB, 0.5 + 0.5 * sin(d * 8.0 + uTime * 0.6));
    gl_FragColor = vec4(color, fade * shimmer);
  }
`;

function createThreadMaterial(nearAtZero: boolean) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uNear: { value: nearAtZero ? 1 : 0 },
      uColorA: { value: new THREE.Color("#9fd8ff") },
      uColorB: { value: new THREE.Color("#e88fef") },
    },
    vertexShader: THREAD_VERTEX_SHADER,
    fragmentShader: THREAD_FRAGMENT_SHADER,
  });
}

// ------------------------------------------------------------------
// CoreOrb: Permanent center fixture — a faceted crystal sphere wrapped
// in a fine particle shell, with a thin axis thread through its poles.
// Replaces the old bone-spine model with a round centerpiece, while
// keeping the exact same job: sit fixed at the origin and rotate only
// with scroll, so the chain (and its orbit-radius math) is unaffected.
// ------------------------------------------------------------------
function CoreOrb({ scrollProgressRef }: { scrollProgressRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null);

  // Same matte-iridescent look the old spine used — dark base that only
  // reads via reflected, rainbow-shifted light. flatShading keeps the
  // faceted/crystal read instead of a smooth, featureless ball.
  const coreMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x0c0c0f,
        emissive: 0x000000,
        metalness: 0.85,
        roughness: 0.42,
        iridescence: 1.0,
        iridescenceIOR: 1.3,
        iridescenceThicknessRange: [100, 900],
        clearcoat: 0.1,
        clearcoatRoughness: 0.7,
        flatShading: true,
        side: THREE.DoubleSide,
      }),
    []
  );

  const topThreadMaterial = useMemo(() => createThreadMaterial(true), []);
  const bottomThreadMaterial = useMemo(() => createThreadMaterial(false), []);

  const particleMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: "#dce8ff",
        size: 0.035,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useEffect(
    () => () => {
      coreMaterial.dispose();
      topThreadMaterial.dispose();
      bottomThreadMaterial.dispose();
      particleMaterial.dispose();
    },
    [coreMaterial, topThreadMaterial, bottomThreadMaterial, particleMaterial]
  );

  // Evenly distribute the particle shell over the sphere via a Fibonacci
  // (golden-angle) lattice — the same even, seam-free coverage the
  // reference orb design shows, with no clustering at the poles.
  const particlePositions = useMemo(() => {
    const positions = new Float32Array(CORE_PARTICLE_COUNT * 3);
    const radius = CORE_RADIUS * CORE_PARTICLE_SHELL;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < CORE_PARTICLE_COUNT; i++) {
      const y = 1 - (i / (CORE_PARTICLE_COUNT - 1)) * 2;
      const ringRadius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;

      positions[i * 3] = Math.cos(theta) * ringRadius * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = Math.sin(theta) * ringRadius * radius;
    }

    return positions;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;

    // Only scroll drives the rotation. Core remains perfectly upright and centered.
    const scrollRotY = scrollProgressRef.current * Math.PI * 4; // Complete 2 full rotations across the sequence

    groupRef.current.rotation.x = 0;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, scrollRotY, 0.1);
    groupRef.current.rotation.z = 0;

    // Ensure the core stays fixed in the center
    groupRef.current.position.set(0, 0, 0);

    topThreadMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    bottomThreadMaterial.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group ref={groupRef}>
      {/* Faceted crystal core */}
      <mesh castShadow receiveShadow>
        <icosahedronGeometry args={[CORE_RADIUS, 1]} />
        <primitive object={coreMaterial} attach="material" />
      </mesh>

      {/* Fine particle shell wrapping the core, echoing the round reference design */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <primitive object={particleMaterial} attach="material" />
      </points>

      {/* Glowing energy-conduit threads through the core's poles, top and bottom —
          thick and bright where they meet the core, tapering to a fine, fading tip */}
      <mesh position={[0, CORE_RADIUS + CORE_THREAD_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.015, 0.05, CORE_THREAD_LENGTH, 16, 1, true]} />
        <primitive object={topThreadMaterial} attach="material" />
      </mesh>
      <mesh position={[0, -(CORE_RADIUS + CORE_THREAD_LENGTH / 2), 0]}>
        <cylinderGeometry args={[0.05, 0.015, CORE_THREAD_LENGTH, 16, 1, true]} />
        <primitive object={bottomThreadMaterial} attach="material" />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------
// Shared helical chain — images are carriages magnetically attached to
// the core, never free-orbiting satellites. There is exactly ONE path:
// a ribbon wrapped around the core at a CONSTANT radius. Every carriage
// is the exact same function of a single chain parameter `u`, offset
// from the one before it by a fixed spacing (train rule) — so image 2
// always follows image 1, image 3 follows image 2, etc.
//
// The climb is a SMOOTH, CONTINUOUS helix/corkscrew — angle and height
// are both plain linear functions of `u`, with no hold-then-step
// quantization. Only scroll drives `u` — there is no idle/automatic
// motion, and the carriage never pauses mid-orbit.
//
// The ring is a PERFECT CAROUSEL: steps-per-loop is set to exactly the
// card count, so every one of the N slots is always occupied by exactly
// one card, evenly spread across the full 360°/full rise, forever. Since
// every carriage shares the identical position function and is offset
// from its neighbor by exactly one whole step, the whole ring moves as a
// single rigid body — the gap between any two neighbors is IDENTICAL and
// CONSTANT at every scroll position, never just "checked once at launch".
// ------------------------------------------------------------------
const CARD_ASPECT = 1.618; // golden ratio, landscape
const CARD_WIDTH = 2.8; // dialed back down from the hero-scale reference sizing — plenty of presence without being oversized
const CARD_HEIGHT = CARD_WIDTH / CARD_ASPECT; // ~1.73, aspect preserved
const GLASS_BORDER_PADDING = 0.05; // thin border, not a thick frame
const GLOW_PADDING = 0.2; // tight halo instead of a large soft glow footprint

const CHAIN_CLEARANCE = 1.75; // base gap kept between the ribbon and the core's outer edge
const ORBIT_RADIUS_MULTIPLIER = 1.6; // 60% wider orbit than before — cards sit well outside the core
const ROW_GAP_FACTOR = 1.15; // starting vertical gap between rows, as a multiple of card height — tighter than before
const MIN_CARD_DISTANCE_FACTOR = 1.05; // thin safety margin on top of the card's own footprint, just enough to avoid touching
const MIN_CARD_DISTANCE = Math.max(CARD_WIDTH, CARD_HEIGHT) * MIN_CARD_DISTANCE_FACTOR;

const CHAIN_TURNS_PER_LOOP = 1; // exactly one whole revolution per lap, so the seam always falls at the same angle and can hide cleanly
const CHAIN_SEAM_ANGLE = Math.PI; // the seam always sits directly behind the core, where it's already hidden
const CHAIN_DIRECTION = -1; // -1 = climb curls back-right -> back-left (flipped from the original back-left -> back-right sweep)
const CHAIN_SPEED = 34; // total chain-units travelled across the full 0..1 scroll range

type ChainConfig = {
  radius: number;
  rise: number;
  stepSize: number;
  angleStep: number;
  anglePerUnit: number;
};

// Resolves the ring's geometry for a given card count and core radius.
// Requirement: "before rendering, check the distance between cards and
// automatically adjust the angle or height if two are too close." Because
// the ring is a rigid, perfectly-even carousel (see comment above), the
// gap between neighboring cards is the SAME everywhere on the ring — so
// checking it once here, at configuration time, is exactly as safe as
// checking it every frame for every pair, at a fraction of the cost.
// If the check fails, it grows the vertical gap and re-checks, exactly
// the "detect too close -> adjust height" loop the spec describes.
function computeChainConfig(cardCount: number, coreRadius: number): ChainConfig {
  const radius = (coreRadius + CHAIN_CLEARANCE) * ORBIT_RADIUS_MULTIPLIER;
  const angleStep = (Math.PI * 2) / cardCount;
  const chordLength = 2 * radius * Math.sin(angleStep / 2);

  let verticalGap = CARD_HEIGHT * ROW_GAP_FACTOR;
  for (let i = 0; i < 20; i++) {
    const neighborDistance = Math.hypot(chordLength, verticalGap);
    if (neighborDistance >= MIN_CARD_DISTANCE) break;
    verticalGap *= 1.15; // too close — push rows further apart and re-check
  }

  const rise = verticalGap * cardCount;
  return {
    radius,
    rise,
    stepSize: verticalGap,
    angleStep,
    anglePerUnit: angleStep / verticalGap,
  };
}

// The one shared function every carriage is evaluated through. Only the
// `u` passed in differs between carriages (by a constant offset) — the
// function itself, and the single ribbon-path it describes, never changes.
function chainPositionAt(u: number, config: ChainConfig) {
  const { radius, rise, anglePerUnit } = config;

  // Continuous progress around the loop — no quantization, no holds:
  // as `u` advances smoothly with scroll, both angle and height advance
  // smoothly with it, tracing an unbroken corkscrew around the core.
  const wrapped = THREE.MathUtils.euclideanModulo(u, rise);
  const frac = wrapped / rise; // 0 -> 1 across one lap

  // Because CHAIN_TURNS_PER_LOOP is a whole number, this always equals
  // CHAIN_SEAM_ANGLE at frac === 0/1, lap after lap, carriage after
  // carriage — the wrap is never a random angle, always the same hidden one.
  const angle = CHAIN_SEAM_ANGLE + u * anglePerUnit * CHAIN_TURNS_PER_LOOP * CHAIN_DIRECTION;

  const x = Math.sin(angle) * radius; // radius is CONSTANT for the whole climb — the ribbon never drifts closer or further
  const z = Math.cos(angle) * radius;
  const y = -rise / 2 + frac * rise;

  // 1 = directly in front (closest to camera), 0 = directly behind the core
  const depthT = THREE.MathUtils.clamp((z / radius + 1) / 2, 0, 1);

  // The seam sits at CHAIN_SEAM_ANGLE (behind the core) every lap, so a
  // fade right at the wrap hides it exactly where it's already occluded.
  const seamFade = Math.min(
    THREE.MathUtils.smoothstep(frac, 0, 0.06),
    THREE.MathUtils.smoothstep(1 - frac, 0, 0.06)
  );

  return { angle, x, y, z, depthT, seamFade };
}

// ------------------------------------------------------------------
// StoryItem: one carriage riding the shared helical chain
// ------------------------------------------------------------------
// Focus tuning: a moderate focus boost (not the dramatic hero-scale
// jump) — cards now face outward radially, so the side-on read comes
// from rotation, not from a huge scale swing.
const FOCUS_WINDOW_START = 0.75; // depthT above which a card starts easing toward "focused"
const BACK_SCALE = 0.92;
const FOCUS_SCALE = 1.25;
const BACK_OPACITY = 0.65; // every card stays clearly visible, never faded to near-invisible
const FOCUS_OPACITY = 1.0;
const BACK_BRIGHTNESS = 0.78;
const FOCUS_BRIGHTNESS = 1.0;
const BACK_GLOW_OPACITY = 0.05;
const FOCUS_GLOW_OPACITY = 0.24;

function StoryItem({
  image,
  index,
  scrollProgressRef,
  chainConfig,
}: {
  image: ShowcaseImage;
  index: number;
  total: number;
  scrollProgressRef: React.MutableRefObject<number>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  chainConfig: ChainConfig;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const imageRef = useRef<THREE.Mesh & { material: THREE.ShaderMaterial & { opacity: number; color: THREE.Color } }>(null);
  const glowRef = useRef<THREE.Mesh & { material: THREE.MeshBasicMaterial }>(null);
  const currentPosition = useRef(new THREE.Vector3());
  const currentScale = useRef(1);
  const currentQuaternion = useRef(new THREE.Quaternion());
  const targetQuaternion = useRef(new THREE.Quaternion());

  // Each card owns its materials so focus (glow, brightness) can be
  // animated per-card instead of leaking across the whole gallery.
  const glassMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.8,
        roughness: 0.2,
        metalness: 0.1,
        clearcoat: 1.0,
      }),
    []
  );
  const glowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#dce8ff",
        transparent: true,
        opacity: BACK_GLOW_OPACITY,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(
    () => () => {
      glassMaterial.dispose();
      glowMaterial.dispose();
    },
    [glassMaterial, glowMaterial]
  );

  useFrame(() => {
    if (!groupRef.current) return;

    // Scroll is the ONLY input driving the chain — no idle time-based
    // motion, no mouse-driven independent movement.
    const scroll = scrollProgressRef.current;

    // This carriage's position along the SHARED ribbon: the whole chain
    // advances with scroll, and every carriage trails the one before it
    // by a fixed constant offset — never an independently-computed path.
    const u = scroll * CHAIN_SPEED - index * chainConfig.stepSize;
    const { angle, x, y, z, depthT, seamFade } = chainPositionAt(u, chainConfig);

    currentPosition.current.lerp(new THREE.Vector3(x, y, z), 0.22);
    groupRef.current.position.copy(currentPosition.current);

    // Focus ramps up only in the last quarter of the approach to the
    // camera, so exactly one card is ever "focused" at a time and every
    // other card sits at (or near) the shared fixed base size.
    const focusT = THREE.MathUtils.smoothstep(depthT, FOCUS_WINDOW_START, 1);

    const targetScale = THREE.MathUtils.lerp(BACK_SCALE, FOCUS_SCALE, focusT) * seamFade;
    currentScale.current = THREE.MathUtils.lerp(currentScale.current, targetScale, 0.22);
    groupRef.current.scale.setScalar(currentScale.current);

    // Radial-facing (activetheory.net/work style): each carriage's face
    // points straight outward from the core along its own orbital
    // angle — the same direction its position vector already points in
    // — so it reads face-on near the front/back of the orbit and edge-on
    // at the sides, instead of always billboarding toward the camera.
    targetQuaternion.current.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    currentQuaternion.current.slerp(targetQuaternion.current, 0.22);
    groupRef.current.quaternion.copy(currentQuaternion.current);

    if (imageRef.current) {
      const targetOpacity = THREE.MathUtils.lerp(BACK_OPACITY, FOCUS_OPACITY, focusT) * seamFade;
      imageRef.current.material.opacity = THREE.MathUtils.lerp(
        imageRef.current.material.opacity,
        targetOpacity,
        0.22
      );
      const brightness = THREE.MathUtils.lerp(BACK_BRIGHTNESS, FOCUS_BRIGHTNESS, focusT);
      imageRef.current.material.color.setScalar(
        THREE.MathUtils.lerp(imageRef.current.material.color.r, brightness, 0.22)
      );
    }

    if (glowRef.current) {
      const targetGlow = THREE.MathUtils.lerp(BACK_GLOW_OPACITY, FOCUS_GLOW_OPACITY, focusT) * seamFade;
      glowRef.current.material.opacity = THREE.MathUtils.lerp(
        glowRef.current.material.opacity,
        targetGlow,
        0.22
      );
    }
  });

  return (
    <group ref={groupRef}>
      {/* Soft additive glow halo — brightens only when this card is focused */}
      <RoundedBox
        ref={glowRef}
        args={[CARD_WIDTH + GLOW_PADDING, CARD_HEIGHT + GLOW_PADDING, 0.02]}
        radius={0.14}
        smoothness={4}
        position={[0, 0, -0.05]}
      >
        <primitive object={glowMaterial} attach="material" />
      </RoundedBox>

      {/* Soft Glass Backplate / White Border */}
      <RoundedBox
        args={[CARD_WIDTH + GLASS_BORDER_PADDING, CARD_HEIGHT + GLASS_BORDER_PADDING, 0.05]}
        radius={0.05}
        smoothness={4}
        position={[0, 0, -0.03]}
        castShadow
        receiveShadow
      >
        <primitive object={glassMaterial} attach="material" />
      </RoundedBox>

      {/* Project Image Foreground */}
      <DreiImage
        ref={imageRef}
        url={image.imageUrl}
        transparent
        scale={[CARD_WIDTH, CARD_HEIGHT]}
        radius={0.04}
      />
    </group>
  );
}

// ------------------------------------------------------------------
// StoryScene: The narrative centerpiece
// ------------------------------------------------------------------
function StoryScene({ scrollProgressRef, mouseRef, images }: { scrollProgressRef: React.MutableRefObject<number>, mouseRef: React.MutableRefObject<{x: number, y: number}>, images: ShowcaseImage[] }) {
  const cameraTarget = useRef(new THREE.Vector3(0, 0, 0));
  const { camera } = useThree();

  const chainConfig = useMemo(
    () => computeChainConfig(images.length, CORE_RADIUS),
    [images.length]
  );

  // The camera sits a fixed distance beyond the ring itself (not a magic
  // constant), so widening the orbit radius can never push the frontmost
  // card uncomfortably close to (or past) the camera.
  const cameraDistanceBeyondRing = 6;

  useFrame(() => {
    // The camera maintains absolute focus on the core.
    const scroll = scrollProgressRef.current;
    const camZBase = chainConfig.radius + cameraDistanceBeyondRing;

    // Camera movement based only on scroll (no mouse tracking)
    const camX = Math.sin(scroll * Math.PI) * 0.5;
    const camY = 0.5 + Math.cos(scroll * Math.PI) * 0.2;
    const camZ = camZBase + Math.sin(scroll * Math.PI * 2) * 0.3;

    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.1);
    camera.lookAt(cameraTarget.current);
  });

  return (
    <>
      <Environment files="/textures/studio_small_09_1k.hdr" />
      
      {/* Premium Cinematic Lighting */}
      <ambientLight intensity={0.15} />
      <directionalLight position={[6, 8, 5]} intensity={2.0} color="#ffeedd" castShadow />
      <spotLight position={[-6, 6, -8]} intensity={3.5} color="#b3d9ff" angle={0.4} penumbra={1} castShadow />
      <pointLight position={[0, -4, 4]} intensity={0.8} color="#ffffff" />

      {/* Colored rim/fill lights — magenta-violet from the left, teal from the right — so the
          core's iridescent facets pick up the same asymmetric color wash as the background. */}
      <pointLight position={[-7, 2, -3]} intensity={2.4} color="#b23fd6" distance={16} decay={2} />
      <pointLight position={[7, -2, -3]} intensity={2.2} color="#2fd6c8" distance={16} decay={2} />

      {/* Cinematic Particles */}
      <Sparkles count={140} scale={15} size={1.2} speed={0.2} opacity={0.22} color="#ffffff" />

      {/* Dust motes hugging the sides of the core so the near field doesn't read as empty */}
      <Sparkles count={220} scale={[6, 16, 6]} size={2.4} speed={0.28} opacity={0.5} color="#bcd4ff" />
      <Sparkles count={160} scale={[7, 14, 7]} size={1.6} speed={0.18} opacity={0.38} color="#ffdcae" />
      <Sparkles count={160} scale={[8, 15, 8]} size={2} speed={0.22} opacity={0.4} color="#e88fef" />
      <Sparkles count={140} scale={[8, 15, 8]} size={1.8} speed={0.2} opacity={0.4} color="#5fe8dd" />

      <Suspense fallback={null}>
        {/* The permanent hero core */}
        <CoreOrb scrollProgressRef={scrollProgressRef} />
      </Suspense>

      {/* The Magnetic Climbing Rail Images */}
      {images.map((img, i) => (
        <StoryItem
          key={img.id}
          image={img}
          index={i}
          total={images.length}
          scrollProgressRef={scrollProgressRef}
          mouseRef={mouseRef}
          chainConfig={chainConfig}
        />
      ))}
      
      {/* Post Processing for premium glow */}
      <EffectComposer>
        <Bloom luminanceThreshold={0.4} mipmapBlur intensity={1.2} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </>
  );
}

// ------------------------------------------------------------------
// Main Component
// ------------------------------------------------------------------
export default function ShowcaseGallery({ images: imagesProp }: { images: ShowcaseImage[] }) {
  const containerRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const lenis = useLenis();

  const images = [...imagesProp].sort((a, b) => a.displayOrder - b.displayOrder);

  useEffect(() => {
    if (!containerRef.current) return;

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        // Extended scroll length so the 11-image climb feels majestic and unhurried
        end: "+=8000", 
        // Scrub: true maps scroll perfectly with ZERO delay when the user stops scrolling
        scrub: true,
        pin: true, 
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });
      
      setTimeout(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }, 300);
    }, containerRef);

    if (lenis) {
      const onLenisScroll = () => ScrollTrigger.update();
      lenis.on("scroll", onLenisScroll);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        lenis.off("scroll", onLenisScroll);
        ctx.revert();
      };
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      ctx.revert();
    };
  }, [lenis]);

  if (images.length === 0) return null;

  return (
    <section ref={containerRef} className={styles.spineSection} id="showcase-gallery">
      <div className={styles.stickyCanvas}>
        <Canvas
          shadows
          gl={{ antialias: false, powerPreference: "high-performance" }}
          camera={{ position: [0, 1, 8], fov: 45 }}
          style={{ width: "100%", height: "100%", background: "transparent" }}
        >
          <StoryScene scrollProgressRef={scrollProgressRef} mouseRef={mouseRef} images={images} />
        </Canvas>
      </div>
    </section>
  );
}
