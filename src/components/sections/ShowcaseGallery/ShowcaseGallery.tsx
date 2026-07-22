"use client";

import { useEffect, useRef, useMemo, Suspense } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Image as DreiImage, Environment, Sparkles, useGLTF, RoundedBox } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { showcaseImages, type ShowcaseImage } from "@/data/showcaseImages";
import { useLenis } from "@/hooks/useLenis";
import styles from "./ShowcaseGallery.module.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// Shared between SpineModel's own scaling and getSpineOuterRadius further
// down, so the orbit radius (computed from the spine's bounding box)
// never drifts out of sync with how large the spine actually renders.
const SPINE_SCALE_NUMERATOR = 18; // bumped up from 13.5 for a bigger, more prominent spine
const SPINE_XZ_MULTIPLIER = 1.7;
const SPINE_Y_MULTIPLIER = 1.55;

// ------------------------------------------------------------------
// SpineModel: Permanent center fixture
// ------------------------------------------------------------------
function SpineModel({ scrollProgressRef, mouseRef }: { scrollProgressRef: React.MutableRefObject<number>, mouseRef: React.MutableRefObject<{x: number, y: number}> }) {
  const gltf = useGLTF("/models/spine.glb");
  const groupRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    if (!gltf || !gltf.scene) return new THREE.Scene();
    
    const scene = gltf.scene.clone();
    const bones: THREE.Bone[] = [];

    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const name = child.name.toLowerCase();
        const isSkull = name.includes("skull") || name.includes("head") || name.includes("cranium") || name.includes("jaw");
        const isLimb = name.includes("arm") || name.includes("leg") || name.includes("hand") || name.includes("foot") || name.includes("femur") || name.includes("tibia") || name.includes("radius") || name.includes("ulna") || name.includes("humerus");
        const isPelvis = name.includes("pelvis") || name.includes("hip");
        const isRibs = name.includes("rib") || name.includes("sternum") || name.includes("clavicle") || name.includes("scapula");

        if (isSkull || isLimb || isPelvis || isRibs) child.visible = false;
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          // Wet, glossy dark base with a wide oil-slick iridescent sheen —
          // matched to the activetheory.net/work reference's smooth
          // holographic vertebrae (no wireframe/grid overlay, just a
          // continuous color-shifting surface).
          (mesh as any).material = new THREE.MeshPhysicalMaterial({
            color: 0x0c0c0f, // Dark black base
            emissive: 0x000000,
            metalness: 1.0,
            roughness: 0.12,
            iridescence: 1.0, // This creates the "variety colors" rainbow shine!
            iridescenceIOR: 1.3,
            iridescenceThicknessRange: [100, 900],
            clearcoat: 1.0,
            clearcoatRoughness: 0.06,
            side: THREE.DoubleSide
          });
        }
      }

      if ((child as THREE.Bone).isBone) {
        const name = child.name.toLowerCase();
        if (name.includes("spine") || name.includes("neck") || name.includes("cervical") || name.includes("thoracic")) {
          bones.push(child as THREE.Bone);
        }
      }
    });

    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0) {
      // Zoomed the spine significantly more
      const baseScale = SPINE_SCALE_NUMERATOR / maxDim;
      // Increased X and Z scales to increase "width/thickness", kept Y at 1.4 for length
      scene.scale.set(baseScale * SPINE_XZ_MULTIPLIER, baseScale * SPINE_Y_MULTIPLIER, baseScale * SPINE_XZ_MULTIPLIER);
    }
    
    const center = box.getCenter(new THREE.Vector3());
    scene.position.set(-center.x, -center.y, -center.z);

    // Cache bones in userData to read safely during useFrame
    scene.userData.bones = bones;

    return scene;
  }, [gltf]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const time = state.clock.getElapsedTime();

    // Breathing and subtle floating (permanent animation)
    const breathScale = 1.0 + Math.sin(time * 2.0) * 0.01;
    groupRef.current.scale.set(breathScale, breathScale, breathScale);
    groupRef.current.position.y = Math.sin(time * 0.8) * 0.1;

    // Combine Scroll Rotation with Mouse Parallax
    const scrollRotY = scrollProgressRef.current * Math.PI * 4; // Complete 2 full rotations across the sequence
    const targetRotX = mouseRef.current.y * 0.5; // Mouse tilts spine up/down
    const targetRotY = scrollRotY + (mouseRef.current.x * 0.5); // Scroll + Mouse left/right
    
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.1);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.1);
    groupRef.current.rotation.z = 0; // Keep perfectly straight on Z
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

// ------------------------------------------------------------------
// Shared helical chain — images are carriages magnetically attached to
// the spine, never free-orbiting satellites. There is exactly ONE path:
// a ribbon wrapped around the spine at a CONSTANT radius. Every carriage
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

const CHAIN_CLEARANCE = 1.75; // base gap kept between the ribbon and the spine's outer edge
const ORBIT_RADIUS_MULTIPLIER = 1.6; // 60% wider orbit than before — cards sit well outside the spine
const ROW_GAP_FACTOR = 1.15; // starting vertical gap between rows, as a multiple of card height — tighter than before
const MIN_CARD_DISTANCE_FACTOR = 1.05; // thin safety margin on top of the card's own footprint, just enough to avoid touching
const MIN_CARD_DISTANCE = Math.max(CARD_WIDTH, CARD_HEIGHT) * MIN_CARD_DISTANCE_FACTOR;

const CHAIN_TURNS_PER_LOOP = 1; // exactly one whole revolution per lap, so the seam always falls at the same angle and can hide cleanly
const CHAIN_SEAM_ANGLE = Math.PI; // the seam always sits directly behind the spine, where it's already hidden
const CHAIN_DIRECTION = -1; // -1 = climb curls back-right -> back-left (flipped from the original back-left -> back-right sweep)
const CHAIN_SPEED = 34; // total chain-units travelled across the full 0..1 scroll range

type ChainConfig = {
  radius: number;
  rise: number;
  stepSize: number;
  angleStep: number;
  anglePerUnit: number;
};

// Resolves the ring's geometry for a given card count and spine radius.
// Requirement: "before rendering, check the distance between cards and
// automatically adjust the angle or height if two are too close." Because
// the ring is a rigid, perfectly-even carousel (see comment above), the
// gap between neighboring cards is the SAME everywhere on the ring — so
// checking it once here, at configuration time, is exactly as safe as
// checking it every frame for every pair, at a fraction of the cost.
// If the check fails, it grows the vertical gap and re-checks, exactly
// the "detect too close -> adjust height" loop the spec describes.
function computeChainConfig(cardCount: number, spineRadius: number): ChainConfig {
  const radius = (spineRadius + CHAIN_CLEARANCE) * ORBIT_RADIUS_MULTIPLIER;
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
  // smoothly with it, tracing an unbroken corkscrew around the spine.
  const wrapped = THREE.MathUtils.euclideanModulo(u, rise);
  const frac = wrapped / rise; // 0 -> 1 across one lap

  // Because CHAIN_TURNS_PER_LOOP is a whole number, this always equals
  // CHAIN_SEAM_ANGLE at frac === 0/1, lap after lap, carriage after
  // carriage — the wrap is never a random angle, always the same hidden one.
  const angle = CHAIN_SEAM_ANGLE + u * anglePerUnit * CHAIN_TURNS_PER_LOOP * CHAIN_DIRECTION;

  const x = Math.sin(angle) * radius; // radius is CONSTANT for the whole climb — the ribbon never drifts closer or further
  const z = Math.cos(angle) * radius;
  const y = -rise / 2 + frac * rise;

  // 1 = directly in front (closest to camera), 0 = directly behind the spine
  const depthT = THREE.MathUtils.clamp((z / radius + 1) / 2, 0, 1);

  // The seam sits at CHAIN_SEAM_ANGLE (behind the spine) every lap, so a
  // fade right at the wrap hides it exactly where it's already occluded.
  const seamFade = Math.min(
    THREE.MathUtils.smoothstep(frac, 0, 0.06),
    THREE.MathUtils.smoothstep(1 - frac, 0, 0.06)
  );

  return { angle, x, y, z, depthT, seamFade };
}

// Computes the spine mesh's outer horizontal radius using the exact same
// bounding-box + scale math SpineModel uses, so the two never drift out
// of sync even if the spine's scale factors change later.
function getSpineOuterRadius(scene: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim <= 0) return CHAIN_CLEARANCE + 1;

  const baseScale = SPINE_SCALE_NUMERATOR / maxDim;
  const scaledX = size.x * baseScale * SPINE_XZ_MULTIPLIER;
  const scaledZ = size.z * baseScale * SPINE_XZ_MULTIPLIER;
  return Math.max(scaledX, scaledZ) / 2;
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
    // points straight outward from the spine along its own orbital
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

  // Same cached GLTF SpineModel uses (useGLTF dedupes by URL, so this is
  // not a second fetch) — read only to derive the chain's ring geometry
  // from the spine's actual bounding box, so it scales automatically if
  // the spine model's own scale factors ever change.
  const { scene: rawSpineScene } = useGLTF("/models/spine.glb");
  const chainConfig = useMemo(
    () => computeChainConfig(images.length, getSpineOuterRadius(rawSpineScene)),
    [rawSpineScene, images.length]
  );

  // The camera sits a fixed distance beyond the ring itself (not a magic
  // constant), so widening the orbit radius can never push the frontmost
  // card uncomfortably close to (or past) the camera.
  const cameraDistanceBeyondRing = 6;

  useFrame(() => {
    // The camera maintains absolute focus on the spine.
    const scroll = scrollProgressRef.current;
    const camZBase = chainConfig.radius + cameraDistanceBeyondRing;

    const camX = Math.sin(scroll * Math.PI) * 0.5;
    const camY = 0.5 + Math.cos(scroll * Math.PI) * 0.2;
    const camZ = camZBase + Math.sin(scroll * Math.PI * 2) * 0.3;

    // Slight mouse tracking
    const finalCamX = camX + (mouseRef.current.x * 0.3);
    const finalCamY = camY - (mouseRef.current.y * 0.3);

    camera.position.lerp(new THREE.Vector3(finalCamX, finalCamY, camZ), 0.1);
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
          spine's iridescent facets pick up the same asymmetric color wash as the background. */}
      <pointLight position={[-7, 2, -3]} intensity={2.4} color="#b23fd6" distance={16} decay={2} />
      <pointLight position={[7, -2, -3]} intensity={2.2} color="#2fd6c8" distance={16} decay={2} />

      {/* Cinematic Particles */}
      <Sparkles count={140} scale={15} size={1.2} speed={0.2} opacity={0.22} color="#ffffff" />

      {/* Dust motes hugging the sides of the spine so the near field doesn't read as empty */}
      <Sparkles count={220} scale={[6, 16, 6]} size={2.4} speed={0.28} opacity={0.5} color="#bcd4ff" />
      <Sparkles count={160} scale={[7, 14, 7]} size={1.6} speed={0.18} opacity={0.38} color="#ffdcae" />
      <Sparkles count={160} scale={[8, 15, 8]} size={2} speed={0.22} opacity={0.4} color="#e88fef" />
      <Sparkles count={140} scale={[8, 15, 8]} size={1.8} speed={0.2} opacity={0.4} color="#5fe8dd" />

      <Suspense fallback={null}>
        {/* The permanent hero spine */}
        <SpineModel scrollProgressRef={scrollProgressRef} mouseRef={mouseRef} />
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
export default function ShowcaseGallery() {
  const containerRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const lenis = useLenis();

  // Exactly 11 narrative images
  const images = [...showcaseImages].sort((a, b) => a.displayOrder - b.displayOrder).slice(0, 11);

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
