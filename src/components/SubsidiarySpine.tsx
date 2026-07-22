"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SUBSIDIARY_CARDS, SubsidiaryCardData } from "../data/subsidiaryCards";
import styles from "./SubsidiarySpine.module.css";
import { EffectComposer, FluidTransitionEffect } from "./FluidTransitionEffect";

interface SubsidiarySpineProps {
  theme: string;
  cards?: SubsidiaryCardData[];
}

interface GalleryImage {
  id: string;
  url: string;
  angle: number; // fixed angle around the spine (radians) — collision-resolved
  radius: number; // orbit radius, including per-image depth jitter
  baseY: number; // deterministic vertical-wave resting height
  floatSpeed: number; // per-image unique bob speed
  floatPhase: number; // per-image unique bob phase
  bobAmount: number; // vertical float amplitude (subtle)
  breatheSpeed: number; // per-image unique breathing-rotation speed
  breathePhase: number; // per-image unique breathing-rotation phase
  breatheAmount: number; // breathing rotation amplitude (1-2deg)
  scaleJitter: number; // subtle per-image scale variance
}

const IMAGE_WIDTH = 0.62;
const IMAGE_HEIGHT = 0.4;
const IMAGE_CORNER_RADIUS = 0.03;
const BORDER_MARGIN = 0.045; // glass-border frame margin around the photo
const GLOW_MARGIN = 0.22; // soft glow halo margin around the photo
const SPINE_URL = "/models/spine.glb";

// --- Orbit Gallery Configuration -------------------------------------------
const ORBIT_PERIOD_SECONDS = 52; // one full slow rotation every ~45-60s
const MIN_CARD_SPACING = 1.05; // minimum allowed 3D distance between card centers
const TILT_MAX_DEG = 3.5; // whole-gallery mouse tilt clamp

function createRoundedPlane(width: number, height: number, radius: number) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();

  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const geometry = new THREE.ShapeGeometry(shape, 18);
  const uv = geometry.attributes.position.clone();
  const positions = geometry.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < positions.count; i += 1) {
    uv.setXY(i, (positions.getX(i) + width / 2) / width, (positions.getY(i) + height / 2) / height);
  }

  geometry.setAttribute("uv", uv);
  geometry.computeVertexNormals();
  return geometry;
}

// Cylindrical-coordinate distance between two cards' resting positions.
function cardDistance(
  a: { angle: number; radius: number; baseY: number },
  b: { angle: number; radius: number; baseY: number }
) {
  const ax = Math.cos(a.angle) * a.radius;
  const az = Math.sin(a.angle) * a.radius;
  const bx = Math.cos(b.angle) * b.radius;
  const bz = Math.sin(b.angle) * b.radius;
  return Math.sqrt((ax - bx) ** 2 + (az - bz) ** 2 + (a.baseY - b.baseY) ** 2);
}

// One-time relaxation pass (run at layout-construction time, not per-frame):
// nudges any two cards that ended up too close apart along angle and height
// until every pair clears MIN_CARD_SPACING. Cheap for a handful of cards and
// guarantees the "never overlap" requirement by construction rather than by
// runtime collision checks.
function resolveCollisions(
  layouts: { angle: number; radius: number; baseY: number }[],
  minSpacing: number,
  iterations = 8
) {
  for (let pass = 0; pass < iterations; pass += 1) {
    let movedAny = false;

    for (let i = 0; i < layouts.length; i += 1) {
      for (let j = i + 1; j < layouts.length; j += 1) {
        const a = layouts[i];
        const b = layouts[j];
        const dist = cardDistance(a, b);
        if (dist >= minSpacing) continue;

        movedAny = true;
        const deficit = minSpacing - dist;
        const avgRadius = (a.radius + b.radius) / 2;
        // Convert the linear shortfall into an angular push at their shared
        // average radius, split between the two cards.
        const angularPush = (deficit / Math.max(avgRadius, 0.5)) * 0.5;
        const verticalPush = deficit * 0.18;

        const direction = Math.sin(a.angle - b.angle) >= 0 ? 1 : -1;
        a.angle += angularPush * direction;
        b.angle -= angularPush * direction;

        if (a.baseY >= b.baseY) {
          a.baseY += verticalPush;
          b.baseY -= verticalPush;
        } else {
          a.baseY -= verticalPush;
          b.baseY += verticalPush;
        }
      }
    }

    if (!movedAny) break;
  }

  return layouts;
}

function SceneLighting({ theme }: { theme: string }) {
  const isDark = theme === "dark";

  return (
    <>
      <ambientLight intensity={isDark ? 0.42 : 0.62} />
      <directionalLight
        castShadow
        position={[2.2, 3.8, 4.2]}
        intensity={2.8}
        color="#fff5e8"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00018}
      />
      <spotLight
        position={[-2.8, 2.1, 2.4]}
        angle={0.44}
        penumbra={0.72}
        intensity={2.3}
        color="#d7e6ff"
        castShadow
      />
      <pointLight position={[1.8, -1.6, -1.7]} intensity={1.25} color="#f6d2b4" />
    </>
  );
}

function SpineModel({
  mouse,
  reducedMotion,
}: {
  mouse: React.MutableRefObject<THREE.Vector2>;
  reducedMotion: React.MutableRefObject<boolean>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const gltf = useGLTF(SPINE_URL);

  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const boneMaterial = new THREE.MeshPhysicalMaterial({
      color: "#cdbda6",
      roughness: 0.64,
      metalness: 0.02,
      clearcoat: 0.18,
      clearcoatRoughness: 0.72,
      sheen: 0.24,
      sheenColor: new THREE.Color("#fff2dd"),
      emissive: new THREE.Color("#3a2a1d"),
      emissiveIntensity: 0.025,
    });
    const discMaterial = new THREE.MeshPhysicalMaterial({
      color: "#bfc8d2",
      roughness: 0.5,
      metalness: 0.02,
      transmission: 0.05,
      thickness: 0.12,
    });

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = child.material?.name?.includes("disc") ? discMaterial : boneMaterial;
    });

    return clone;
  }, [gltf.scene]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const time = state.clock.elapsedTime;
    const motion = reducedMotion.current ? 0.25 : 1;

    const idleY = Math.sin(time * 0.64) * 0.045 * motion;
    const idleRotY = Math.sin(time * 0.34) * THREE.MathUtils.degToRad(2.6) * motion;
    const idleRotZ = Math.sin(time * 0.42 + 1.1) * THREE.MathUtils.degToRad(1.2) * motion;

    // Mouse only ever nudges the spine a few degrees for parallax — the
    // image orbit's own mouse tilt is handled separately in OrbitGallery.
    const parallaxRotX = mouse.current.y * THREE.MathUtils.degToRad(4) * motion;
    const parallaxRotY = mouse.current.x * THREE.MathUtils.degToRad(6) * motion;

    groupRef.current.position.y = idleY;
    groupRef.current.rotation.z = idleRotZ;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, idleRotY + parallaxRotY, 0.06);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, parallaxRotX, 0.06);
  });

  return (
    <group ref={groupRef} scale={1.8} position={[0, 0.02, 0]}>
      <primitive object={scene} />
    </group>
  );
}

const DUST_COUNT = 480;

function DustField({
  theme,
  mouse,
  reducedMotion,
}: {
  theme: string;
  mouse: React.MutableRefObject<THREE.Vector2>;
  reducedMotion: React.MutableRefObject<boolean>;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, basePositions, speeds, seeds } = useMemo(() => {
    const positions = new Float32Array(DUST_COUNT * 3);
    const basePositions = new Float32Array(DUST_COUNT * 3);
    const speeds = new Float32Array(DUST_COUNT);
    const seeds = new Float32Array(DUST_COUNT);

    for (let i = 0; i < DUST_COUNT; i += 1) {
      const radius = 1.25 + Math.random() * 2.7;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 3.4;

      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;

      speeds[i] = 0.05 + Math.random() * 0.09;
      seeds[i] = Math.random() * Math.PI * 2;
    }

    return { positions, basePositions, speeds, seeds };
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const time = state.clock.elapsedTime;
    const motion = reducedMotion.current ? 0.3 : 1;
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;

    for (let i = 0; i < DUST_COUNT; i += 1) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const bz = basePositions[i * 3 + 2];
      const seed = seeds[i];

      const rise = ((time * speeds[i] * motion + seed * 0.5) % 3.4);

      arr[i * 3] = bx + Math.sin(time * 0.18 + seed) * 0.09;
      arr[i * 3 + 1] = -1.7 + ((by + 1.7 + rise) % 3.4);
      arr[i * 3 + 2] = bz + Math.cos(time * 0.16 + seed) * 0.09;
    }

    attr.needsUpdate = true;
    pointsRef.current.rotation.y = mouse.current.x * 0.05 * motion;
  });

  const isDark = theme === "dark";

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={isDark ? 0.026 : 0.02}
        color={isDark ? "#bcd4ff" : "#cbaa82"}
        transparent
        opacity={isDark ? 0.55 : 0.42}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

interface OrbitImageGeometries {
  photo: THREE.ShapeGeometry;
  border: THREE.ShapeGeometry;
  glow: THREE.ShapeGeometry;
}

interface OrbitImageMaterials {
  border: THREE.MeshPhysicalMaterial;
  glow: THREE.MeshBasicMaterial;
  shadow: THREE.MeshBasicMaterial;
}

function OrbitImage({
  image,
  orbitGroupRef,
  reducedMotion,
  geometries,
  sharedMaterials,
}: {
  image: GalleryImage;
  orbitGroupRef: React.RefObject<THREE.Group | null>;
  reducedMotion: React.MutableRefObject<boolean>;
  geometries: OrbitImageGeometries;
  sharedMaterials: OrbitImageMaterials;
}) {
  const billboardRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const texture = useLoader(THREE.TextureLoader, image.url);
  const invParentQuat = useRef(new THREE.Quaternion());
  const worldPos = useRef(new THREE.Vector3());
  const currentScale = useRef(1);

  // Fixed resting position within the (rotating) orbit group — the group's
  // own rotation carries every card around the spine, so per-image logic
  // only ever adds a small independent float/breathe on top of this anchor.
  const anchor = useMemo(
    () => new THREE.Vector3(Math.cos(image.angle) * image.radius, image.baseY, Math.sin(image.angle) * image.radius),
    [image.angle, image.radius, image.baseY]
  );

  useFrame((state) => {
    if (!billboardRef.current || !orbitGroupRef.current) return;

    const time = state.clock.elapsedTime;
    const motion = reducedMotion.current ? 0.35 : 1;

    // Gentle vertical bob — every card has its own speed/phase so nothing
    // moves in lockstep.
    const bob = Math.sin(time * image.floatSpeed + image.floatPhase) * image.bobAmount * motion;
    billboardRef.current.position.set(anchor.x, anchor.y + bob, anchor.z);

    // True billboard: cancel the orbit group's own rotation so the card's
    // world-space orientation always equals the (fixed) camera's, then layer
    // a tiny independent breathing rotation on top.
    invParentQuat.current.copy(orbitGroupRef.current.quaternion).invert();
    billboardRef.current.quaternion.copy(invParentQuat.current).multiply(state.camera.quaternion);
    const breathe = Math.sin(time * image.breatheSpeed + image.breathePhase) * image.breatheAmount * motion;
    billboardRef.current.rotateZ(breathe);

    // Subtle scale-by-depth: cards nearer the fixed camera read very
    // slightly larger. Kept small and smoothed so it never feels dramatic.
    billboardRef.current.getWorldPosition(worldPos.current);
    const dist = state.camera.position.distanceTo(worldPos.current);
    const depthScale = THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(dist, 2.0, 6.5, 1.12, 0.88), 0.82, 1.16);
    const targetScale = depthScale * image.scaleJitter;
    currentScale.current = THREE.MathUtils.lerp(currentScale.current, targetScale, 0.08);
    billboardRef.current.scale.setScalar(currentScale.current);

    if (materialRef.current && materialRef.current.opacity < 1) {
      materialRef.current.opacity = THREE.MathUtils.lerp(materialRef.current.opacity, 1, 0.08);
    }
  });

  return (
    <group ref={billboardRef} position={anchor}>
      {/* Soft additive glow halo — a cheap stand-in for full bloom */}
      <mesh geometry={geometries.glow} position={[0, 0, -0.025]}>
        <primitive object={sharedMaterials.glow} attach="material" />
      </mesh>
      {/* Frosted glass border frame */}
      <mesh geometry={geometries.border} position={[0, 0, -0.01]}>
        <primitive object={sharedMaterials.border} attach="material" />
      </mesh>
      {/* Drop shadow silhouette */}
      <mesh geometry={geometries.photo} position={[0.035, -0.035, -0.006]}>
        <primitive object={sharedMaterials.shadow} attach="material" />
      </mesh>
      <mesh geometry={geometries.photo} castShadow receiveShadow>
        <meshStandardMaterial
          ref={materialRef}
          map={texture}
          roughness={0.55}
          metalness={0.04}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function OrbitGallery({
  images,
  orbitGroupRef,
  mouse,
  reducedMotion,
}: {
  images: GalleryImage[];
  orbitGroupRef: React.RefObject<THREE.Group | null>;
  mouse: React.MutableRefObject<THREE.Vector2>;
  reducedMotion: React.MutableRefObject<boolean>;
}) {
  const geometries = useMemo<OrbitImageGeometries>(
    () => ({
      photo: createRoundedPlane(IMAGE_WIDTH, IMAGE_HEIGHT, IMAGE_CORNER_RADIUS),
      border: createRoundedPlane(IMAGE_WIDTH + BORDER_MARGIN, IMAGE_HEIGHT + BORDER_MARGIN, IMAGE_CORNER_RADIUS * 1.4),
      glow: createRoundedPlane(IMAGE_WIDTH + GLOW_MARGIN, IMAGE_HEIGHT + GLOW_MARGIN, IMAGE_CORNER_RADIUS * 2),
    }),
    []
  );

  // Shared materials: every card's border/glow/shadow is visually identical,
  // so a single instance of each is reused across all of them.
  const sharedMaterials = useMemo<OrbitImageMaterials>(
    () => ({
      border: new THREE.MeshPhysicalMaterial({
        color: "#eef3fb",
        transparent: true,
        opacity: 0.2,
        roughness: 0.25,
        transmission: 0.55,
        thickness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      glow: new THREE.MeshBasicMaterial({
        color: "#ffe9c9",
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      shadow: new THREE.MeshBasicMaterial({
        color: "#05070b",
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    }),
    []
  );

  useEffect(
    () => () => {
      geometries.photo.dispose();
      geometries.border.dispose();
      geometries.glow.dispose();
      sharedMaterials.border.dispose();
      sharedMaterials.glow.dispose();
      sharedMaterials.shadow.dispose();
    },
    [geometries, sharedMaterials]
  );

  useFrame((_, delta) => {
    if (!orbitGroupRef.current) return;
    const motion = reducedMotion.current ? 0.2 : 1;

    // Slow, continuous rotation around the spine — the only thing that
    // actually moves the gallery; the camera itself never moves.
    const angularSpeed = (Math.PI * 2) / ORBIT_PERIOD_SECONDS;
    orbitGroupRef.current.rotation.y += delta * angularSpeed * motion;

    // Whole-gallery mouse tilt (a few degrees), never per-image rotation.
    const targetTiltX = mouse.current.y * THREE.MathUtils.degToRad(TILT_MAX_DEG);
    const targetTiltZ = -mouse.current.x * THREE.MathUtils.degToRad(TILT_MAX_DEG);
    orbitGroupRef.current.rotation.x = THREE.MathUtils.lerp(orbitGroupRef.current.rotation.x, targetTiltX, 0.05);
    orbitGroupRef.current.rotation.z = THREE.MathUtils.lerp(orbitGroupRef.current.rotation.z, targetTiltZ, 0.05);
  });

  return (
    <group ref={orbitGroupRef}>
      {images.map((image) => (
        <OrbitImage
          key={image.id}
          image={image}
          orbitGroupRef={orbitGroupRef}
          reducedMotion={reducedMotion}
          geometries={geometries}
          sharedMaterials={sharedMaterials}
        />
      ))}
    </group>
  );
}

function SoftShadowPlane() {
  return (
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.46, 0]}>
      <planeGeometry args={[4.8, 3.8]} />
      <shadowMaterial transparent opacity={0.18} />
    </mesh>
  );
}

function SpineScene({
  theme,
  images,
  mouse,
  reducedMotion,
}: {
  theme: string;
  images: GalleryImage[];
  mouse: React.MutableRefObject<THREE.Vector2>;
  reducedMotion: React.MutableRefObject<boolean>;
}) {
  const orbitGroupRef = useRef<THREE.Group>(null);

  return (
    <>
      <color attach="background" args={[theme === "dark" ? "#06080d" : "#f6f4ef"]} />
      <fog attach="fog" args={[theme === "dark" ? "#06080d" : "#f6f4ef", 5.2, 8.6]} />
      <SceneLighting theme={theme} />
      <DustField theme={theme} mouse={mouse} reducedMotion={reducedMotion} />
      <Suspense fallback={null}>
        <OrbitGallery images={images} orbitGroupRef={orbitGroupRef} mouse={mouse} reducedMotion={reducedMotion} />
        <SpineModel mouse={mouse} reducedMotion={reducedMotion} />
      </Suspense>
      <SoftShadowPlane />
    </>
  );
}

export default function SubsidiarySpine({
  theme,
  cards = SUBSIDIARY_CARDS,
}: SubsidiarySpineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useRef(0);
  const mouseTarget = useRef(new THREE.Vector2(0, 0));
  const mouse = useRef(new THREE.Vector2(0, 0));
  const reducedMotion = useRef(false);
  const [isMobile, setIsMobile] = useState(false);

  const images = useMemo<GalleryImage[]>(() => {
    const count = cards.length;
    if (count === 0) return [];

    // Generous, clear-of-the-spine base radius (~50% farther out than the
    // old 1.0 / 1.6 values), plus a little per-card depth jitter so some
    // cards sit slightly closer and some slightly farther.
    const baseRadius = isMobile ? 1.55 : 2.45;
    const radiusJitter = isMobile ? 0.22 : 0.32;
    const angleStep = (Math.PI * 2) / count;
    const verticalAmplitude = isMobile ? 0.55 : 0.85;

    // Even angular spacing first, each with a small deterministic jitter
    // (well under half a step) so the ring reads as organic, not robotic —
    // then a gentle per-index vertical wave for height variation.
    const layouts = cards.map((_, index) => {
      const seed = index * 1.37;
      const angle = index * angleStep + Math.sin(seed * 2.9) * angleStep * 0.22;
      const radius = baseRadius + Math.sin(seed * 6.1) * radiusJitter;
      // Golden-angle-ish multiplier keeps the wave from repeating in a
      // simple up/down/up/down pattern across neighbors.
      const baseY = Math.sin(index * 2.4 + 0.6) * verticalAmplitude;
      return { angle, radius, baseY };
    });

    // Highest-priority guarantee: no two cards may end up closer than
    // MIN_CARD_SPACING, resolved once here rather than checked every frame.
    resolveCollisions(layouts, MIN_CARD_SPACING);

    return cards.map((card, index) => {
      const seed = index * 1.37;
      const layout = layouts[index];

      return {
        id: card.id,
        url: card.photoUrl,
        angle: layout.angle,
        radius: layout.radius,
        baseY: layout.baseY,
        floatSpeed: 0.18 + (Math.sin(seed * 3.4) * 0.5 + 0.5) * 0.22,
        floatPhase: seed * 5.0,
        bobAmount: 0.045 + (Math.cos(seed * 4.2) * 0.5 + 0.5) * 0.03,
        breatheSpeed: 0.12 + (Math.sin(seed * 2.1) * 0.5 + 0.5) * 0.14,
        breathePhase: seed * 3.3,
        breatheAmount: THREE.MathUtils.degToRad(1 + (Math.cos(seed * 1.7) * 0.5 + 0.5) * 1),
        scaleJitter: 0.94 + (Math.sin(seed * 5.6) * 0.5 + 0.5) * 0.12,
      };
    });
  }, [cards, isMobile]);

  // Responsive split — matchMedia keeps this live across resizes/rotations,
  // unlike a one-time width check.
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      { isMobile: "(max-width: 880px)", isDesktop: "(min-width: 881px)" },
      (context) => {
        const conditions = context.conditions as { isMobile: boolean } | undefined;
        setIsMobile(Boolean(conditions?.isMobile));
      }
    );

    return () => mm.revert();
  }, []);

  // Respect prefers-reduced-motion: dampen (not remove) the scroll-driven
  // rotation, idle bob, and spine parallax rather than freezing the section.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedMotion.current = query.matches;
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const handlePointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      mouseTarget.current.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1)
      );
    };

    const handlePointerLeave = () => mouseTarget.current.set(0, 0);
    element.addEventListener("pointermove", handlePointerMove);
    element.addEventListener("pointerleave", handlePointerLeave);

    const tick = () => {
      mouse.current.lerp(mouseTarget.current, 0.045);
    };

    gsap.ticker.add(tick);

    return () => {
      element.removeEventListener("pointermove", handlePointerMove);
      element.removeEventListener("pointerleave", handlePointerLeave);
      gsap.ticker.remove(tick);
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const trigger = ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top bottom",
      end: "bottom top",
      scrub: 1.6,
      onUpdate: (self) => {
        scrollProgress.current = self.progress;
      },
    });

    return () => trigger.kill();
  }, []);

  // Async texture/GLTF loads can shift layout after ScrollTrigger has
  // already measured the page — refresh once everything has settled.
  useEffect(() => {
    const handleLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", handleLoad);
    return () => window.removeEventListener("load", handleLoad);
  }, []);

  return (
    <section ref={containerRef} className={styles.section} id="subsidiary-spine">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.06, isMobile ? 5.4 : 4.7], fov: isMobile ? 42 : 37, near: 0.1, far: 24 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        className={styles.canvas}
      >
        <SpineScene theme={theme} images={images} mouse={mouse} reducedMotion={reducedMotion} />
        <EffectComposer>
          <FluidTransitionEffect mouse={mouse} scrollProgress={scrollProgress} theme={theme} />
        </EffectComposer>
      </Canvas>
    </section>
  );
}

useGLTF.preload(SPINE_URL);
