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
  angle: number;
  radius: number;
  y: number;
  zDepth: number;
  speed: number;
  floatOffset: number;
  tilt: [number, number, number];
}

const IMAGE_WIDTH = 0.56;
const IMAGE_HEIGHT = 0.36;
const IMAGE_RADIUS = 0.028;
const SPINE_URL = "/models/spine.glb";
const STEP_ANGLES = [
  Math.PI,
  0,
  Math.PI * 0.78,
  Math.PI * 0.22,
  -Math.PI * 0.58,
  Math.PI * 1.58,
  Math.PI * 1.12,
  -Math.PI * 0.12,
  Math.PI * 0.92,
  Math.PI * 0.08,
];
const STEP_DEPTHS = [0.2, 0.34, -0.28, -0.18, 0.42, -0.34, 0.12, -0.26, 0.3, -0.14];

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

function SpineModel() {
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

    groupRef.current.position.y = Math.sin(time * 0.64) * 0.045;
    groupRef.current.rotation.y = Math.sin(time * 0.34) * THREE.MathUtils.degToRad(2.6);
    groupRef.current.rotation.z = Math.sin(time * 0.42 + 1.1) * THREE.MathUtils.degToRad(1.2);
  });

  return (
    <group ref={groupRef} scale={1.34} position={[0, 0.02, 0]}>
      <primitive object={scene} />
    </group>
  );
}

function FloatingImage({
  image,
  index,
  mouse,
  scrollProgress,
  geometry,
}: {
  image: GalleryImage;
  index: number;
  mouse: React.MutableRefObject<THREE.Vector2>;
  scrollProgress: React.MutableRefObject<number>;
  geometry: THREE.ShapeGeometry;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const texture = useLoader(THREE.TextureLoader, image.url);

  useFrame((state) => {
    if (!groupRef.current) return;

    const time = state.clock.elapsedTime;
    const scrollOrbit = scrollProgress.current * Math.PI * 1.16;
    const heavyMouseX = mouse.current.x;
    const heavyMouseY = mouse.current.y;
    const angle = image.angle + scrollOrbit + heavyMouseX * 0.13;
    const radius = image.radius + Math.sin(time * 0.42 + image.floatOffset) * 0.025;
    const floatY = image.y + Math.sin(time * image.speed + image.floatOffset) * 0.07;
    const depthWave = Math.cos(time * (image.speed * 0.64) + image.floatOffset) * 0.055;
    const x = Math.cos(angle) * radius + heavyMouseX * (0.08 + index * 0.002);
    const z = Math.sin(angle) * radius + image.zDepth + heavyMouseY * 0.13 + depthWave;

    groupRef.current.position.lerp(new THREE.Vector3(x, floatY + heavyMouseY * 0.05, z), 0.055);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      image.tilt[0] + heavyMouseY * 0.16 + Math.sin(time * image.speed) * 0.025,
      0.05
    );
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      -angle + Math.PI / 2 + heavyMouseX * 0.22,
      0.05
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      image.tilt[2] + heavyMouseX * 0.08 + Math.sin(time * image.speed + index) * 0.018,
      0.05
    );

    if (materialRef.current) {
      const depth = THREE.MathUtils.clamp((z + 1.05) / 2.1, 0, 1);
      materialRef.current.opacity = THREE.MathUtils.lerp(materialRef.current.opacity, 0.58 + depth * 0.42, 0.08);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          ref={materialRef}
          map={texture}
          roughness={0.72}
          metalness={0.02}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geometry} position={[0.035, -0.035, -0.045]}>
        <meshBasicMaterial color="#05070b" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function FloatingGallery({
  images,
  mouse,
  scrollProgress,
}: {
  images: GalleryImage[];
  mouse: React.MutableRefObject<THREE.Vector2>;
  scrollProgress: React.MutableRefObject<number>;
}) {
  const geometry = useMemo(() => createRoundedPlane(IMAGE_WIDTH, IMAGE_HEIGHT, IMAGE_RADIUS), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <>
      {images.map((image, index) => (
        <FloatingImage
          key={image.id}
          image={image}
          index={index}
          mouse={mouse}
          scrollProgress={scrollProgress}
          geometry={geometry}
        />
      ))}
    </>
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
  scrollProgress,
}: {
  theme: string;
  images: GalleryImage[];
  mouse: React.MutableRefObject<THREE.Vector2>;
  scrollProgress: React.MutableRefObject<number>;
}) {
  return (
    <>
      <color attach="background" args={[theme === "dark" ? "#06080d" : "#f6f4ef"]} />
      <fog attach="fog" args={[theme === "dark" ? "#06080d" : "#f6f4ef", 4.4, 7.2]} />
      <SceneLighting theme={theme} />
      <Suspense fallback={null}>
        <FloatingGallery images={images} mouse={mouse} scrollProgress={scrollProgress} />
        <SpineModel />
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
  const [isMobile, setIsMobile] = useState(false);

  const images = useMemo<GalleryImage[]>(() => {
    const mobileRadius = isMobile ? 0.38 : 0.46;
    const stepGap = isMobile ? 0.19 : 0.23;
    const stepStart = ((cards.length - 1) * stepGap) / 2;

    return cards.map((card, index) => {
      const sidePush = index % 2 === 0 ? 0.02 : 0.07;
      return {
        id: card.id,
        url: card.photoUrl,
        angle: STEP_ANGLES[index % STEP_ANGLES.length],
        radius: mobileRadius + sidePush,
        y: stepStart - index * stepGap,
        zDepth: STEP_DEPTHS[index % STEP_DEPTHS.length],
        speed: 0.62 + (index % 6) * 0.095,
        floatOffset: index * 0.77,
        tilt: [
          THREE.MathUtils.degToRad((index % 3 - 1) * 2.2),
          THREE.MathUtils.degToRad((index % 4 - 1.5) * 3.4),
          THREE.MathUtils.degToRad((index % 5 - 2) * 1.8),
        ],
      };
    });
  }, [cards, isMobile]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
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

  return (
    <section ref={containerRef} className={styles.section} id="subsidiary-spine">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.06, isMobile ? 4.3 : 3.65], fov: isMobile ? 42 : 37, near: 0.1, far: 20 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        className={styles.canvas}
      >
        <SpineScene theme={theme} images={images} mouse={mouse} scrollProgress={scrollProgress} />
        <EffectComposer>
          <FluidTransitionEffect mouse={mouse} scrollProgress={scrollProgress} theme={theme} />
        </EffectComposer>
      </Canvas>
    </section>
  );
}

useGLTF.preload(SPINE_URL);
