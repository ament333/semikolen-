"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Html, RoundedBox } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import * as THREE from "three";
import styles from "../page.module.css";

type ThemeName = "light" | "dark";
type DivisionKey = "io" | "ai" | "org";

type Division = {
  key: DivisionKey;
  site: string;
  label: string;
  copy: string;
  position: [number, number, number];
};

const divisions: Division[] = [
  {
    key: "io",
    site: "SEMIKOLEN.IO",
    label: "Software Engineering",
    copy:
      "Our dedicated software engineering company, where we harness the power of code to create cutting-edge solutions - from bespoke applications to scalable software systems.",
    position: [-2.35, 0.72, 0],
  },
  {
    key: "ai",
    site: "SEMIKOLEN.AI",
    label: "Artificial Intelligence",
    copy:
      "Leveraging the potential of AI, we pioneer advancements in machine learning, natural language processing, and data analytics - transforming industries and redefining possibilities.",
    position: [2.28, 0.65, 0],
  },
  {
    key: "org",
    site: "SEMIKOLEN.ORG",
    label: "Technology Education",
    copy:
      "Empowering the next generation of tech enthusiasts through our training institute - hands-on learning experiences and industry-relevant education that shapes future tech leaders.",
    position: [0, -1.42, 0.15],
  },
];

const palettes = {
  light: {
    bg: "#FAF8F5",
    shell: "#F4EFE6",
    panel: "#FAF8F5",
    glass: "#EAE2D5",
    accent: "#A67B5B",
    accent2: "#C89F7A",
    glow: "#FFD9A3",
    text: "#1e1b18",
    beam: "#C89F7A",
  },
  dark: {
    bg: "#06070B",
    shell: "#0C0E15",
    panel: "#121622",
    glass: "#1A2033",
    accent: "#7CA7FF",
    accent2: "#C89F7A",
    glow: "#7CA7FF",
    text: "#FAF8F5",
    beam: "#7CA7FF",
  },
};

function Beam({
  target,
  theme,
  active,
}: {
  target: [number, number, number];
  theme: ThemeName;
  active: boolean;
}) {
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const pulseRef = useRef<THREE.MeshBasicMaterial>(null);
  const palette = palettes[theme];

  const transform = useMemo(() => {
    const start = new THREE.Vector3(0, 0, 0);
    const end = new THREE.Vector3(...target);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const direction = end.clone().sub(start);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize()
    );
    return { mid, quaternion, length: direction.length() };
  }, [target]);

  useFrame((state) => {
    const wave = (Math.sin(state.clock.elapsedTime * 2.8 + target[0]) + 1) / 2;
    if (materialRef.current) {
      materialRef.current.color.set(palette.beam);
      materialRef.current.opacity = (active ? 0.72 : 0.32) + wave * 0.18;
    }
    if (pulseRef.current) {
      pulseRef.current.color.set(palette.glow);
      pulseRef.current.opacity = (active ? 0.18 : 0.06) + wave * 0.12;
    }
  });

  return (
    <group position={transform.mid} quaternion={transform.quaternion}>
      <mesh>
        <cylinderGeometry args={[0.012, 0.012, transform.length, 16]} />
        <meshBasicMaterial
          ref={materialRef}
          color={palette.beam}
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.045, 0.045, transform.length, 18]} />
        <meshBasicMaterial
          ref={pulseRef}
          color={palette.glow}
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Core({ theme, inView }: { theme: ThemeName; inView: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const palette = palettes[theme];

  useEffect(() => {
    if (!groupRef.current || !inView) return;
    gsap.fromTo(
      groupRef.current.scale,
      { x: 0.04, y: 0.04, z: 0.04 },
      { x: 1, y: 1, z: 1, duration: 1.1, ease: "elastic.out(1, 0.55)" }
    );
  }, [inView]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = t * 0.24;
    groupRef.current.rotation.x = Math.sin(t * 0.8) * 0.08;
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1.05 + Math.sin(t * 2.4) * 0.08);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.66, 48, 48]} />
        <meshBasicMaterial
          color={palette.glow}
          transparent
          opacity={theme === "dark" ? 0.16 : 0.13}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh castShadow>
        <icosahedronGeometry args={[0.46, 3]} />
        <meshPhysicalMaterial
          color={palette.shell}
          emissive={palette.glow}
          emissiveIntensity={theme === "dark" ? 0.42 : 0.2}
          roughness={0.22}
          metalness={0.35}
          transmission={0.28}
          thickness={0.8}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.67, 0.009, 12, 96]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <mesh rotation={[0.3, 0.2, Math.PI / 2]}>
        <torusGeometry args={[0.79, 0.006, 12, 96]} />
        <meshBasicMaterial color={palette.beam} transparent opacity={0.42} toneMapped={false} />
      </mesh>
      <Html center distanceFactor={9} style={{ pointerEvents: "none" }}>
        <div className={styles.aboutCoreLabel}>SEMIKOLEN</div>
      </Html>
    </group>
  );
}

function CodeModule({ theme }: { theme: ThemeName }) {
  const palette = palettes[theme];
  return (
    <>
      <RoundedBox args={[1.45, 0.94, 0.12]} radius={0.08} smoothness={8}>
        <meshPhysicalMaterial
          color={palette.panel}
          transparent
          opacity={0.78}
          roughness={0.18}
          metalness={0.16}
          transmission={0.18}
          clearcoat={1}
          emissive={palette.accent}
          emissiveIntensity={theme === "dark" ? 0.13 : 0.04}
        />
      </RoundedBox>
      <group position={[-0.48, 0.18, 0.08]}>
        {Array.from({ length: 8 }).map((_, index) => (
          <mesh key={index} position={[0.04 + (index % 3) * 0.06, -index * 0.085, 0.005]}>
            <boxGeometry args={[0.46 + (index % 4) * 0.1, 0.018, 0.01]} />
            <meshBasicMaterial
              color={index % 3 === 0 ? palette.glow : palette.accent}
              transparent
              opacity={0.42 + (index % 3) * 0.13}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
      <mesh position={[0.52, 0.22, 0.09]}>
        <torusGeometry args={[0.18, 0.008, 10, 48]} />
        <meshBasicMaterial color={palette.accent} transparent opacity={0.8} toneMapped={false} />
      </mesh>
    </>
  );
}

function AiModule({ theme }: { theme: ThemeName }) {
  const palette = palettes[theme];
  const nodes = useMemo(
    () => [
      [-0.34, 0.18, 0.08],
      [0.0, 0.36, 0.15],
      [0.35, 0.15, 0.05],
      [-0.24, -0.22, 0.12],
      [0.28, -0.28, 0.16],
      [0.02, -0.02, 0.28],
    ] as [number, number, number][],
    []
  );

  return (
    <>
      <mesh>
        <sphereGeometry args={[0.6, 36, 36]} />
        <meshPhysicalMaterial
          color={palette.glass}
          transparent
          opacity={0.32}
          roughness={0.1}
          metalness={0.2}
          transmission={0.5}
          thickness={1.4}
          emissive={palette.glow}
          emissiveIntensity={theme === "dark" ? 0.18 : 0.08}
        />
      </mesh>
      {nodes.map((node, index) => (
        <mesh key={index} position={node}>
          <sphereGeometry args={[index === 5 ? 0.08 : 0.055, 20, 20]} />
          <meshBasicMaterial color={index === 5 ? palette.accent2 : palette.glow} toneMapped={false} />
        </mesh>
      ))}
      {nodes.slice(0, -1).map((node, index) => {
        const end = nodes[(index + 2) % nodes.length];
        const start = new THREE.Vector3(...node);
        const target = new THREE.Vector3(...end);
        const mid = start.clone().add(target).multiplyScalar(0.5);
        const dir = target.clone().sub(start);
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        return (
          <mesh key={`thread-${index}`} position={mid} quaternion={quat}>
            <cylinderGeometry args={[0.006, 0.006, dir.length(), 10]} />
            <meshBasicMaterial color={palette.beam} transparent opacity={0.58} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
}

function EducationModule({ theme }: { theme: ThemeName }) {
  const palette = palettes[theme];
  return (
    <>
      <group rotation={[0.22, 0, 0]}>
        <RoundedBox args={[0.62, 0.5, 0.06]} radius={0.045} smoothness={7} position={[-0.31, -0.04, 0]}>
          <meshPhysicalMaterial color={palette.panel} roughness={0.28} clearcoat={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.62, 0.5, 0.06]} radius={0.045} smoothness={7} position={[0.31, -0.04, 0]}>
          <meshPhysicalMaterial color={palette.shell} roughness={0.28} clearcoat={0.8} />
        </RoundedBox>
        <mesh position={[0, 0.23, 0.06]}>
          <boxGeometry args={[0.98, 0.04, 0.035]} />
          <meshStandardMaterial color={palette.accent} metalness={0.45} roughness={0.25} />
        </mesh>
      </group>
      <group position={[0, 0.36, 0.05]}>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.58, 0.58, 0.045]} />
          <meshPhysicalMaterial
            color={palette.accent}
            emissive={palette.accent2}
            emissiveIntensity={theme === "dark" ? 0.12 : 0.05}
            roughness={0.22}
            metalness={0.35}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[0, -0.26, 0.02]}>
          <cylinderGeometry args={[0.018, 0.018, 0.46, 12]} />
          <meshBasicMaterial color={palette.glow} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.02, 0.22]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshBasicMaterial color={palette.glow} transparent opacity={0.65} toneMapped={false} />
      </mesh>
    </>
  );
}

function Satellite({
  division,
  theme,
  active,
  index,
  inView,
  onHover,
  onSelect,
}: {
  division: Division;
  theme: ThemeName;
  active: boolean;
  index: number;
  inView: boolean;
  onHover: (key: DivisionKey | null) => void;
  onSelect: (key: DivisionKey) => void;
}) {
  const outerRef = useRef<THREE.Group>(null);
  const floatRef = useRef<THREE.Group>(null);
  const palette = palettes[theme];

  useEffect(() => {
    if (!outerRef.current || !inView) return;
    gsap.fromTo(
      outerRef.current.scale,
      { x: 0.03, y: 0.03, z: 0.03 },
      { x: 1, y: 1, z: 1, duration: 1, delay: 0.3 + index * 0.16, ease: "back.out(1.8)" }
    );
    gsap.fromTo(
      outerRef.current.rotation,
      { y: -0.8, z: index % 2 ? -0.25 : 0.25 },
      { y: 0, z: 0, duration: 1.1, delay: 0.3 + index * 0.16, ease: "power3.out" }
    );
  }, [inView, index]);

  useFrame((state) => {
    if (!floatRef.current) return;
    const t = state.clock.elapsedTime + index * 1.3;
    const targetScale = active ? 1.12 : 1;
    floatRef.current.position.y = Math.sin(t * 1.2) * 0.07;
    floatRef.current.rotation.y = Math.sin(t * 0.8) * 0.16;
    floatRef.current.rotation.z = Math.cos(t * 0.65) * 0.045;
    floatRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
  });

  return (
    <group
      ref={outerRef}
      position={division.position}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.classList.add("hovering-link");
        onHover(division.key);
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        document.body.classList.remove("hovering-link");
        onHover(null);
      }}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(division.key);
      }}
    >
      <group ref={floatRef}>
        <pointLight color={palette.glow} intensity={active ? 1.6 : 0.75} distance={3.2} />
        {division.key === "io" && <CodeModule theme={theme} />}
        {division.key === "ai" && <AiModule theme={theme} />}
        {division.key === "org" && <EducationModule theme={theme} />}
        <mesh visible={false}>
          <sphereGeometry args={[0.85, 16, 16]} />
        </mesh>
        <Html position={[0, -0.72, 0]} center distanceFactor={8} style={{ pointerEvents: "none" }}>
          <div className={`${styles.aboutSceneTag} ${active ? styles.aboutSceneTagActive : ""}`}>
            <strong>{division.site}</strong>
            <span>{division.label}</span>
          </div>
        </Html>
      </group>
    </group>
  );
}

function ConstellationScene({
  theme,
  inView,
  activeKey,
  onHover,
  onSelect,
}: {
  theme: ThemeName;
  inView: boolean;
  activeKey: DivisionKey;
  onHover: (key: DivisionKey | null) => void;
  onSelect: (key: DivisionKey) => void;
}) {
  const palette = palettes[theme];

  return (
    <>
      <Environment files="/models/studio.hdr" />
      <ambientLight intensity={theme === "dark" ? 0.42 : 0.82} color={theme === "dark" ? "#2A3E5C" : "#FFF8EE"} />
      <directionalLight position={[4, 5, 5]} intensity={theme === "dark" ? 1.4 : 1.9} color={theme === "dark" ? "#7CA7FF" : "#FFF0E0"} />
      <pointLight position={[0, 0, 2.2]} intensity={theme === "dark" ? 2.1 : 1.5} color={palette.glow} />

      <group position={[0, 0.04, 0]}>
        {divisions.map((division) => (
          <Beam
            key={`beam-${division.key}`}
            target={division.position}
            theme={theme}
            active={division.key === activeKey}
          />
        ))}
        <Core theme={theme} inView={inView} />
        {divisions.map((division, index) => (
          <Satellite
            key={division.key}
            division={division}
            theme={theme}
            active={division.key === activeKey}
            index={index}
            inView={inView}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
      </group>
    </>
  );
}

export default function AboutConstellation({ theme }: { theme: ThemeName }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<DivisionKey | null>(null);
  const [selectedKey, setSelectedKey] = useState<DivisionKey>("io");
  const activeKey = hoveredKey ?? selectedKey;
  const activeDivision = divisions.find((division) => division.key === activeKey) ?? divisions[0];

  useEffect(() => {
    const target = sectionRef.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.35 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="about" ref={sectionRef} className={styles.aboutConstellationSection}>
      <div className="section-container">
        <div className={styles.aboutConstellationGrid}>
          <motion.div
            className={styles.aboutConstellationIntro}
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.45 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.aboutLabel}>About Semikolen</div>
            <h2 className={styles.aboutConstellationTitle}>WE ARE SEMIKOLEN</h2>
            <p className={styles.aboutConstellationCopy}>
              At Semikolen, we are at the forefront of innovation in software engineering. We house a
              diverse portfolio of subsidiaries, each specializing in unique aspects of technology -
              helping you navigate the ever-evolving landscape with diverse expertise and innovative
              solutions.
            </p>
          </motion.div>

          <div className={styles.aboutConstellationStage}>
            <Canvas
              shadows
              dpr={[1, 1.8]}
              camera={{ position: [0, 0.25, 5.45], fov: 43 }}
              gl={{ antialias: true, alpha: true }}
              style={{ background: "transparent" }}
            >
              <ConstellationScene
                theme={theme}
                inView={inView}
                activeKey={activeKey}
                onHover={setHoveredKey}
                onSelect={setSelectedKey}
              />
            </Canvas>

            <AnimatePresence mode="wait">
              <motion.article
                key={activeDivision.key}
                className={styles.aboutConstellationCard}
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={styles.aboutConstellationCardSite}>{activeDivision.site}</div>
                <h3>{activeDivision.label}</h3>
                <p>{activeDivision.copy}</p>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
