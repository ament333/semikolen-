"use client";

import React, { useRef, useMemo, useEffect, useState, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Text, Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Physics, RigidBody, CuboidCollider, RapierRigidBody } from "@react-three/rapier";
import gsap from "gsap";
import styles from "../page.module.css";
import { getSceneState } from "./BackgroundManager";

// ─── Procedural Wood Impact Sound Synthesizer using Web Audio API ────────────
let audioCtx: AudioContext | null = null;

function playWoodImpactSound(volume: number) {
  if (typeof window === "undefined") return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    // Create a primary low oscillator for the deep thud of wood
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(120 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.15);

    gainNode.gain.setValueAtTime(volume * 0.7, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.16);

    // Create a high-frequency click/snap to simulate the contact click
    const clickOsc = audioCtx.createOscillator();
    const clickGain = audioCtx.createGain();

    clickOsc.type = "sine";
    clickOsc.frequency.setValueAtTime(1200 + Math.random() * 300, now);
    clickOsc.frequency.exponentialRampToValueAtTime(300, now + 0.03);

    clickGain.gain.setValueAtTime(volume * 0.35, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    clickOsc.connect(clickGain);
    clickGain.connect(audioCtx.destination);

    clickOsc.start(now);
    clickOsc.stop(now + 0.04);
  } catch (e) {
    console.warn("Failed to play procedural audio", e);
  }
}

// ─── Runtime Debug Flag ───────────────────────────────────────────────────────
// Set to true to enable the on-screen debug overlay. Press Shift+D to toggle.
const DEBUG_OVERLAY = false;

const MONO_FONT = "https://cdn.jsdelivr.net/gh/JetBrains/JetBrainsMono@2.304/fonts/ttf/JetBrainsMono-Regular.ttf";

type Theme = "light" | "dark";

interface SemikolenEngineProps {
  theme: Theme;
  scrollRef: React.RefObject<number>;
  scrollProgress: number;
  activeProject: number;
  socialBurst: { platform: string; trigger: number } | null;
  onCourseSelect?: (name: string) => void;
  physicsActive: boolean;
  setPhysicsActive: (val: boolean) => void;
}

// ─── Visual Color Palette ───────────────────────────────────────────────────
const PALETTES = {
  light: {
    bg: new THREE.Color("#FAF8F5"),
    systems: new THREE.Color("#7CA7FF"),
    futures: new THREE.Color("#A67B5B"),
    context: new THREE.Color("#C89F7A"),  
    portal: new THREE.Color("#B8CAFF"),
  },
  dark: {
    bg: new THREE.Color("#121622"),
    systems: new THREE.Color("#7CA7FF"),
    futures: new THREE.Color("#4F6CC5"),
    context: new THREE.Color("#B8CAFF"),
    portal: new THREE.Color("#4F6CC5"),
  },
};

// ─── Custom Shaders ─────────────────────────────────────────────────────────

// Swirling black hole / wormhole portal shader
const PortalShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uColor: { value: new THREE.Color("#7CA7FF") },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uProgress;
    uniform vec3 uColor;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv - vec2(0.5);
      float r = length(uv);
      float angle = atan(uv.y, uv.x);
      
      // Swirling rings
      float swirl = sin(r * 25.0 - uTime * 4.0 + angle * 2.0) * 0.5 + 0.5;
      float glow = smoothstep(0.5, 0.0, r) * 1.5;
      
      // Moving energy waves
      float wave = sin(r * 15.0 - uTime * 6.0) * 0.5 + 0.5;
      
      vec3 finalColor = mix(uColor, vec3(0.05, 0.02, 0.1), r * 1.8) + vec3(swirl * 0.25) + vec3(wave * 0.15);
      
      gl_FragColor = vec4(finalColor, glow * (0.2 + swirl * 0.8) * uProgress);
    }
  `,
};

// Wobbly plasma reactor core shader
const ReactorShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color("#7CA7FF") },
  },
  vertexShader: `
    uniform float uTime;
    varying vec3 vNormal;
    varying vec3 vPosition;

    void main() {
      vNormal = normal;
      vPosition = position;
      
      // Create wobbly displacement waves on reactor surface
      float disp = sin(position.x * 6.0 + uTime * 3.0) 
                 * cos(position.y * 5.0 + uTime * 2.5) 
                 * sin(position.z * 4.0 + uTime * 3.5) * 0.12;
                 
      vec3 newPosition = position + normal * disp;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColor;
    varying vec3 vNormal;
    varying vec3 vPosition;

    void main() {
      vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
      float fresnel = pow(1.0 - max(0.0, dot(vNormal, viewDir)), 3.0);
      
      float pulse = sin(uTime * 3.5) * 0.12 + 0.88;
      vec3 glowColor = uColor * (fresnel * 2.5 + 0.25) * pulse;
      
      gl_FragColor = vec4(glowColor, fresnel * 0.85 + 0.15);
    }
  `,
};

// ─── Subtle Ambient Constellation Grid Background ───────────────────────────
function GlobalAmbientBackground({ theme }: { theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);
  const colors = PALETTES[theme];

  // Generate static nodes in a sphere in the far background
  const nodes = useMemo(() => {
    const count = 75;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      pts.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 55,
          (Math.random() - 0.5) * 35,
          -18 + (Math.random() - 0.5) * 12
        )
      );
    }
    return pts;
  }, []);

  const linePoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dist = nodes[i].distanceTo(nodes[j]);
        if (dist < 9) {
          pts.push(nodes[i]);
          pts.push(nodes[j]);
        }
      }
    }
    return pts;
  }, [nodes]);

  const lineGeo = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(linePoints);
  }, [linePoints]);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = time * 0.012;
      groupRef.current.rotation.z = Math.sin(time * 0.003) * 0.03;
    }
  });

  return (
    <group ref={groupRef} name="GlobalAmbient">
      {/* Ambient stars — frustumCulled=false prevents culling as camera flies around */}
      {nodes.map((p, idx) => (
        <mesh key={idx} position={p} frustumCulled={false}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial color={colors.systems} transparent opacity={0.22} />
        </mesh>
      ))}
      {/* Connecting lines */}
      <lineSegments geometry={lineGeo} frustumCulled={false}>
        <lineBasicMaterial color={colors.context} transparent opacity={0.06} />
      </lineSegments>
    </group>
  );
}

// ─── Scene 1: Semicolon Engine & Emergent Streams ────────────────────────────
// ─── Custom Volumetric Light Beam component ───────────────────────────────
interface VolumetricBeamProps {
  scrollRef: React.RefObject<number>;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: THREE.Color;
  maxOpacity?: number;
}

function VolumetricBeam({ scrollRef, position, rotation, scale, color, maxOpacity = 0.4 }: VolumetricBeamProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  
  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    const time = state.clock.getElapsedTime();
    
    const active = progress <= 0.14;
    if (meshRef.current) {
      meshRef.current.visible = active;
    }
    if (!active) return;
    
    // Scale beam opacity: fade in up to 0.08, then fade out before Scene 2 starts (0.12)
    const beamOpacity = Math.max(0, Math.min(progress / 0.08, 1.0)) * Math.max(0, Math.min((0.13 - progress) / 0.04, 1.0));
    
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = time;
      materialRef.current.uniforms.uOpacity.value = beamOpacity * maxOpacity;
      materialRef.current.uniforms.uColor.value = color;
    }
  });

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uColor: { value: color },
    uOpacity: { value: 0 },
  }), [color]);

  return (
    <mesh ref={meshRef} position={position} rotation={rotation} scale={scale}>
      <cylinderGeometry args={[0.08, 1.8, 16, 24, 8, true]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vPosition;
          uniform float uTime;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            
            // Wobble vertices slightly for ambient fluid feel
            vec3 pos = position;
            pos.x += sin(pos.y * 1.5 + uTime * 0.7) * 0.08;
            pos.z += cos(pos.y * 1.5 + uTime * 0.6) * 0.08;
            
            vPosition = pos;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vPosition;
          void main() {
            // Fade out at ends
            float edgeFadeY = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
            
            // Fresnel edge falloff
            vec3 viewDir = vec3(0.0, 0.0, 1.0);
            float dotProduct = dot(normalize(vNormal), viewDir);
            float fresnel = pow(1.0 - abs(dotProduct), 2.0);
            
            // Volumetric dust particles
            float dust = sin(vPosition.y * 4.0 - uTime * 1.2) * cos(vPosition.x * 3.0 + uTime * 1.0) * 0.5 + 0.5;
            dust += sin(vPosition.z * 6.0 + uTime * 1.5) * 0.25;
            dust = max(0.0, dust);
            
            float intensity = (fresnel * 0.65 + dust * 0.35) * edgeFadeY * uOpacity;
            gl_FragColor = vec4(uColor, intensity);
          }
        `}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ─── Scene 1: Semicolon Engine & Emergent Streams ────────────────────────────
function SemicolonEngine({ scrollRef, theme }: { scrollRef: React.RefObject<number>; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const bottomRef = useRef<THREE.Group>(null);
  const shardRefs = useRef<(THREE.Mesh | null)[]>([]);
  
  const colors = PALETTES[theme];

  const commaCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, -0.3, 0),
      new THREE.Vector3(-0.04, -0.65, 0),
      new THREE.Vector3(-0.25, -0.9, 0),
    ]);
  }, []);

  const obsidianMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: theme === "dark" ? new THREE.Color("#05080c") : new THREE.Color("#dcd8d0"),
      roughness: 0.04,
      metalness: 0.25,
      transmission: 0.88,
      thickness: 1.8,
      ior: 1.65,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      attenuationColor: theme === "dark" ? new THREE.Color("#3c6eb4") : new THREE.Color("#b4845c"),
      attenuationDistance: 0.4,
      transparent: true,
      opacity: 1.0,
      envMapIntensity: 2.0,
    });
  }, [theme]);

  const coreMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: colors.systems,
      emissive: colors.systems,
      emissiveIntensity: theme === "dark" ? 2.5 : 1.2,
      roughness: 0.1,
      metalness: 0.9,
    });
  }, [colors, theme]);

  const shards = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 15; i++) {
      const radius = 1.8 + Math.random() * 2.2;
      const angle = (i / 15) * Math.PI * 2 + Math.random() * 0.4;
      const y = (Math.random() - 0.5) * 3.5;
      const scale = 0.06 + Math.random() * 0.12;
      const speed = 0.05 + Math.random() * 0.2;
      arr.push({ radius, angle, y, scale, speed });
    }
    return arr;
  }, []);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    const time = state.clock.getElapsedTime();

    // Semicolon splits open vertically and horizontally as user scrolls
    const splitT = Math.min(progress / 0.12, 1.0);
    const verticalOffset = THREE.MathUtils.lerp(0.8, 2.5, splitT);
    const horizontalOffset = THREE.MathUtils.lerp(0.0, 0.4, splitT);
    const depthOffset = THREE.MathUtils.lerp(0.0, 0.5, splitT);

    if (topRef.current) {
      topRef.current.position.set(horizontalOffset, verticalOffset, -depthOffset);
      topRef.current.rotation.y = time * 0.2 + progress * Math.PI * 0.8;
      topRef.current.rotation.x = Math.sin(time * 0.3) * 0.05;
    }
    if (bottomRef.current) {
      bottomRef.current.position.set(-horizontalOffset, -verticalOffset, depthOffset);
      bottomRef.current.rotation.y = -time * 0.15 - progress * Math.PI * 0.8;
      bottomRef.current.rotation.x = Math.cos(time * 0.3) * 0.05;
    }

    // Animate floating crystal shards
    shards.forEach((shard, idx) => {
      const mesh = shardRefs.current[idx];
      if (mesh) {
        // Shards orbit slower or faster depending on scroll
        const scrollOrbitFactor = 1.0 + progress * 5.0;
        const curAngle = shard.angle + time * shard.speed * scrollOrbitFactor;
        mesh.position.x = Math.sin(curAngle) * shard.radius;
        mesh.position.z = Math.cos(curAngle) * shard.radius;
        mesh.position.y = shard.y + Math.sin(time * 0.4 + shard.angle) * 0.3;
        mesh.rotation.x = time * 0.15 + idx;
        mesh.rotation.y = time * 0.22 + idx;
        
        // Dissolve shards slightly past Scene 1
        if (progress > 0.12) {
          const fade = Math.max(0, 1 - (progress - 0.12) / 0.06);
          mesh.scale.setScalar(shard.scale * fade);
        } else {
          mesh.scale.setScalar(shard.scale);
        }
      }
    });

    if (groupRef.current) {
      groupRef.current.rotation.y = time * 0.05 + progress * Math.PI * 0.5;
      groupRef.current.rotation.z = Math.sin(time * 0.2) * 0.03;

      // Scale down and dissolve in scene 2, re-scale in scene 5 (Courses) and scene 8 (Portal)
      if (progress > 0.12 && progress < 0.22) {
        const outT = (progress - 0.12) / 0.1;
        groupRef.current.scale.setScalar(1 - outT);
      } else if (progress >= 0.22 && progress < 0.50) {
        groupRef.current.scale.setScalar(0.001);
      } else if (progress >= 0.50 && progress <= 0.65) {
        const t = (progress - 0.50) / 0.15;
        const fadeIn = THREE.MathUtils.smoothstep(t, 0.0, 0.2);
        const fadeOut = THREE.MathUtils.smoothstep(1.0 - t, 0.0, 0.2);
        groupRef.current.scale.setScalar(Math.min(fadeIn, fadeOut) * 1.3);
      } else if (progress > 0.65 && progress < 0.90) {
        groupRef.current.scale.setScalar(0.001);
      } else if (progress >= 0.90) {
        groupRef.current.scale.setScalar(0.001);
      } else {
        groupRef.current.scale.setScalar(1.0);
      }
    }
  });

  return (
    <group ref={groupRef} name="Semicolon">
      {/* Volumetric light beams piercing through the split rift */}
      <VolumetricBeam
        scrollRef={scrollRef}
        position={[0, 0, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[1, 1, 1]}
        color={colors.systems}
        maxOpacity={theme === "dark" ? 0.35 : 0.18}
      />
      <VolumetricBeam
        scrollRef={scrollRef}
        position={[0, 0.2, -0.2]}
        rotation={[Math.PI / 2, -0.3, 0]}
        scale={[0.7, 0.7, 0.8]}
        color={colors.futures}
        maxOpacity={theme === "dark" ? 0.22 : 0.12}
      />
      <VolumetricBeam
        scrollRef={scrollRef}
        position={[0, -0.2, 0.2]}
        rotation={[Math.PI / 2, 0.3, 0]}
        scale={[0.7, 0.7, 0.8]}
        color={colors.context}
        maxOpacity={theme === "dark" ? 0.22 : 0.12}
      />

      {/* Orbiting Obsidian Glass Shards */}
      {shards.map((shard, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            shardRefs.current[idx] = el;
          }}
          geometry={new THREE.IcosahedronGeometry(1, 0)}
          material={obsidianMaterial}
        />
      ))}

      {/* Top Dot: Glass-jacketed energy core */}
      <group ref={topRef} position={[0, 0.8, 0]}>
        {/* Core glowing element */}
        <mesh material={coreMaterial}>
          <icosahedronGeometry args={[0.35, 1]} />
        </mesh>
        {/* Outer refracting obsidian glass jacket */}
        <mesh material={obsidianMaterial}>
          <icosahedronGeometry args={[0.62, 1]} />
        </mesh>
      </group>

      {/* Bottom Comma: Glass-jacketed energy core */}
      <group ref={bottomRef} position={[0, -0.8, 0]}>
        <group position={[0, 0, 0]}>
          <mesh material={coreMaterial}>
            <icosahedronGeometry args={[0.35, 1]} />
          </mesh>
          <mesh material={obsidianMaterial}>
            <icosahedronGeometry args={[0.62, 1]} />
          </mesh>
        </group>
        
        {/* Curved comma tail */}
        <group position={[0, 0.05, 0]}>
          <mesh material={coreMaterial}>
            <tubeGeometry args={[commaCurve, 16, 0.045, 8, false]} />
          </mesh>
          <mesh material={obsidianMaterial}>
            <tubeGeometry args={[commaCurve, 16, 0.11, 12, false]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// ─── Scene 1: Floating Streams ────────────────────────────────────────────────
function EnergeticStreams({ scrollRef, theme }: { scrollRef: React.RefObject<number>; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);
  const colors = PALETTES[theme];

  const streamPaths = useMemo(() => {
    return [
      // SYSTEMS stream (flies left-back)
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-2, 1, -3),
        new THREE.Vector3(-4.5, 0.5, -6),
        new THREE.Vector3(-6, -1, -9),
      ]),
      // FUTURES stream (flies right-front)
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(2.5, -0.8, -2.5),
        new THREE.Vector3(5, 1, -5.5),
        new THREE.Vector3(7, -0.2, -8.5),
      ]),
      // CONTEXT stream (flies straight down-back)
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.5, -2, -3),
        new THREE.Vector3(-0.5, -3.5, -6),
        new THREE.Vector3(0, -4.5, -9),
      ]),
    ];
  }, []);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    if (groupRef.current) {
      groupRef.current.visible = progress <= 0.12;
    }
  });

  return (
    <group ref={groupRef} name="EnergeticStreams">
      {streamPaths.map((curve, idx) => {
        const streamNames = ["SYSTEMS", "FUTURES", "CONTEXT"];
        return (
          <group key={idx}>
            <mesh>
              <tubeGeometry args={[curve, 32, 0.02, 8, false]} />
              <meshBasicMaterial color={colors.systems} transparent opacity={0.35} />
            </mesh>
            <mesh>
              <tubeGeometry args={[curve, 32, 0.005, 4, false]} />
              <meshBasicMaterial color={colors.futures} />
            </mesh>
            {/* Volumetric letters along the stream */}
            <Text
              position={curve.getPointAt(0.65)}
              fontSize={0.25}
              color={colors.systems}
              font={MONO_FONT}
            >
              {streamNames[idx]}
            </Text>
          </group>
        );
      })}
    </group>
  );
}

// ─── Scene 2: Semikolen.io Data City & Highways ──────────────────────────────
function SoftwareCity({ scrollRef, theme }: { scrollRef: React.RefObject<number>; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);
  const colors = PALETTES[theme];

  // Grid structures representing servers & highways
  const grids = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => ({
      pos: new THREE.Vector3(
        ((idx % 4) - 1.5) * 5.5,
        -2.5,
        -10 - Math.floor(idx / 4) * 8
      ),
      size: [1.2 + Math.random() * 0.8, 2.5 + Math.random() * 4.5, 1.2 + Math.random() * 0.8] as [number, number, number],
    }));
  }, []);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    const time = state.clock.getElapsedTime();
    if (groupRef.current) {
      const active = progress > 0.12 && progress <= 0.25;
      groupRef.current.visible = active;
      if (active) {
        // City structure rotates and shifts on scroll
        const t = (progress - 0.12) / 0.13;
        groupRef.current.position.z = THREE.MathUtils.lerp(10, -3, t);
        groupRef.current.rotation.y = time * 0.03 + t * 0.1;
      }
    }
  });

  return (
    <group ref={groupRef} name="SoftwareCity">
      {/* Floating Server Racks */}
      {grids.map((g, idx) => (
        <group key={idx} position={g.pos}>
          <mesh frustumCulled={false}>
            <boxGeometry args={g.size} />
            <meshStandardMaterial
              color={colors.systems}
              wireframe
              transparent
              opacity={0.16}
            />
          </mesh>
          <mesh position={[0, g.size[1]/2, 0]} frustumCulled={false}>
            <boxGeometry args={[0.04, g.size[1], 0.04]} />
            <meshBasicMaterial color={colors.futures} transparent opacity={0.3} />
          </mesh>
          {/* LED blink light */}
          {idx % 2 === 0 && (
            <mesh position={[0, g.size[1]/2 - 0.2, g.size[2]/2 + 0.01]} frustumCulled={false}>
              <planeGeometry args={[0.08, 0.08]} />
              <meshBasicMaterial color={colors.systems} />
            </mesh>
          )}
        </group>
      ))}

      {/* Massive Glowing Data Highways */}
      <gridHelper args={[80, 40, colors.systems, colors.context]} position={[0, -2.5, -20]} />
    </group>
  );
}

// ─── Scene 3: Neural Network & AI Living Objects ─────────────────────────────
function NeuralNetwork({ scrollRef, theme }: { scrollRef: React.RefObject<number>; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);
  const helixRef = useRef<THREE.Group>(null);
  const hypercubeRef = useRef<THREE.Group>(null);
  const chartRef = useRef<THREE.Group>(null);
  const colors = PALETTES[theme];

  // Random node coordinates
  const nodes = useMemo(() => {
    return Array.from({ length: 30 }, () => new THREE.Vector3(
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 8,
      -8 - Math.random() * 10
    ));
  }, []);

  // Memoized — prevents new TubeGeometry allocations on every re-render at scroll frequency
  const lineCurves = useMemo(() => {
    return Array.from({ length: 20 }, (_, idx) => {
      const from = nodes[idx % nodes.length];
      const to = nodes[(idx * 3 + 2) % nodes.length];
      return new THREE.LineCurve3(from, to);
    });
  }, [nodes]);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    const time = state.clock.getElapsedTime();

    if (groupRef.current) {
      const active = progress > 0.25 && progress <= 0.38;
      groupRef.current.visible = active;
      if (active) {
        const t = (progress - 0.25) / 0.13;
        groupRef.current.position.z = THREE.MathUtils.lerp(12, -2, t);
        groupRef.current.rotation.y = time * 0.04;
      }
    }

    // Spin AI living objects
    if (helixRef.current) helixRef.current.rotation.y = time * 0.8;
    if (hypercubeRef.current) {
      hypercubeRef.current.rotation.x = time * 0.4;
      hypercubeRef.current.rotation.y = time * 0.5;
    }
    if (chartRef.current) {
      chartRef.current.position.y = Math.sin(time * 2.0) * 0.08;
    }
  });

  return (
    <group ref={groupRef} name="NeuralNetwork">
      {/* Growing Neural Network Nodes */}
      {nodes.map((pos, idx) => (
        <mesh key={idx} position={pos} frustumCulled={false}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color={colors.systems} transparent opacity={0.6} />
        </mesh>
      ))}

      {/* Pulsing Interconnective lines — use memoized curves */}
      <group>
        {lineCurves.map((curve, idx) => (
          <mesh key={idx} frustumCulled={false}>
            <tubeGeometry args={[curve, 8, 0.008, 4, false]} />
            <meshBasicMaterial color={colors.context} transparent opacity={0.15} />
          </mesh>
        ))}
      </group>

      {/* Living Object 1: Machine Learning (Hypercube) */}
      <group ref={hypercubeRef} position={[-3.5, 1.2, -6]}>
        <mesh>
          <boxGeometry args={[0.9, 0.9, 0.9]} />
          <meshStandardMaterial color={colors.systems} wireframe roughness={0.1} metalness={0.9} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.45, 0.45, 0.45]} />
          <meshBasicMaterial color={colors.futures} wireframe />
        </mesh>
        <Text position={[0, 0.7, 0]} fontSize={0.15} color={colors.systems} font={MONO_FONT}>
          Machine Learning
        </Text>
      </group>

      {/* Living Object 2: Natural Language Processing (Helix) */}
      <group ref={helixRef} position={[3.5, -1.0, -8]}>
        {Array.from({ length: 12 }).map((_, idx) => {
          const angle = (idx / 12) * Math.PI * 4;
          const y = (idx / 12) * 1.5 - 0.75;
          const r = 0.35;
          const p1 = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
          const p2 = new THREE.Vector3(-Math.cos(angle) * r, y, -Math.sin(angle) * r);
          return (
            <group key={idx}>
              <mesh position={p1}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color={colors.futures} />
              </mesh>
              <mesh position={p2}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color={colors.systems} />
              </mesh>
            </group>
          );
        })}
        <Text position={[0, 1.0, 0]} fontSize={0.15} color={colors.systems} font={MONO_FONT}>
          Natural Language Processing
        </Text>
      </group>

      {/* Living Object 3: Data Analytics (Glass bar chart) */}
      <group ref={chartRef} position={[0, 1.5, -7]}>
        {Array.from({ length: 4 }).map((_, idx) => {
          const height = 0.4 + idx * 0.25;
          const x = (idx - 1.5) * 0.28;
          return (
            <mesh key={idx} position={[x, height / 2 - 0.4, 0]}>
              <cylinderGeometry args={[0.08, 0.08, height, 16]} />
              <meshPhysicalMaterial
                color={colors.context}
                roughness={0.1}
                transmission={0.9}
                thickness={0.5}
                transparent
                opacity={0.65}
              />
            </mesh>
          );
        })}
        <Text position={[0, 0.8, 0]} fontSize={0.15} color={colors.systems} font={MONO_FONT}>
          Data Analytics
        </Text>
      </group>
    </group>
  );
}

// ─── Scene 4: Semikolen.org & Robotics Lab ───────────────────────────────────
function EducationPathway({ scrollRef, theme }: { scrollRef: React.RefObject<number>; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;

    if (groupRef.current) {
      const active = progress > 0.38 && progress <= 0.5;
      groupRef.current.visible = active;
    }
  });

  return (
    <group ref={groupRef} name="EducationPathway" />
  );
}

// ─── Scene 5: Courses Reactor & Energy Modules ───────────────────────────────
// ─── Course Node Mesh Geometries ─────────────────────────────────────────────
function CourseNodeMesh({ type, colors }: { type: string; colors: any }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const gear2Ref = useRef<THREE.Mesh>(null);
  const scanRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.x = t * 0.35;
      meshRef.current.rotation.y = t * 0.45;
    }
    if (gear2Ref.current) {
      gear2Ref.current.rotation.y = -t * 0.65;
      gear2Ref.current.rotation.x = t * 0.25;
    }
    if (scanRingRef.current) {
      scanRingRef.current.position.y = Math.sin(t * 3.5) * 0.22;
    }
  });

  switch (type) {
    case "ai": // AI: Large central intelligence core, neural particles orbit around it
      return (
        <group>
          <mesh ref={meshRef}>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshStandardMaterial color={colors.systems} roughness={0.1} metalness={0.9} emissive={colors.systems} emissiveIntensity={0.3} />
          </mesh>
          <mesh rotation={[Math.PI / 4, 0, 0]}>
            <torusGeometry args={[0.42, 0.012, 4, 24]} />
            <meshBasicMaterial color={colors.futures} transparent opacity={0.6} />
          </mesh>
        </group>
      );

    case "kids": // KIDS CODING: Colorful learning cube with playful animations
      return (
        <mesh ref={meshRef}>
          <boxGeometry args={[0.35, 0.35, 0.35]} />
          <meshStandardMaterial color={colors.futures} roughness={0.2} metalness={0.4} wireframe />
        </mesh>
      );

    case "automation": // SOFTWARE AUTOMATION: Mechanical robotic core
      return (
        <group>
          <mesh ref={meshRef}>
            <torusGeometry args={[0.22, 0.06, 8, 24]} />
            <meshStandardMaterial color={colors.context} roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh ref={gear2Ref} position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.18, 0.05, 8, 24]} />
            <meshStandardMaterial color={colors.systems} roughness={0.1} metalness={0.9} />
          </mesh>
        </group>
      );

    case "marketing": // DIGITAL MARKETING: Data sphere with analytics streams
      return (
        <group>
          <mesh ref={meshRef}>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial color={colors.context} roughness={0.5} metalness={0.1} wireframe />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.015, 4, 24]} />
            <meshBasicMaterial color={colors.systems} />
          </mesh>
        </group>
      );

    case "mean": // MEAN: Framework reactor node
      return (
        <mesh ref={meshRef}>
          <torusKnotGeometry args={[0.15, 0.05, 48, 8]} />
          <meshStandardMaterial color={colors.futures} roughness={0.15} metalness={0.8} />
        </mesh>
      );

    case "devops": // DevOps: Infrastructure command module
      return (
        <group>
          <mesh ref={meshRef}>
            <octahedronGeometry args={[0.26, 0]} />
            <meshStandardMaterial color={colors.systems} roughness={0.1} metalness={0.9} />
          </mesh>
          {/* 3 small orbiting satellites */}
          {Array.from({ length: 3 }).map((_, i) => {
            const angle = (i * Math.PI * 2) / 3;
            return (
              <mesh key={i} position={[Math.cos(angle) * 0.42, Math.sin(angle) * 0.2, Math.sin(angle) * 0.42]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshBasicMaterial color={colors.context} />
              </mesh>
            );
          })}
        </group>
      );

    case "prompt": // PROMPT ENGINEERING: Floating AI crystal
      return (
        <mesh ref={meshRef}>
          <icosahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color={colors.systems} roughness={0.05} metalness={0.95} emissive={colors.systems} emissiveIntensity={0.3} />
        </mesh>
      );

    case "native": // REACT NATIVE: Mobile ecosystem orb
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshStandardMaterial color={colors.systems} roughness={0.2} metalness={0.8} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <torusGeometry args={[0.28, 0.01, 4, 24]} />
            <meshBasicMaterial color={colors.context} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <torusGeometry args={[0.28, 0.01, 4, 24]} />
            <meshBasicMaterial color={colors.context} />
          </mesh>
        </group>
      );

    case "uiux": // UI/UX: Design hologram
      return (
        <mesh ref={meshRef}>
          <dodecahedronGeometry args={[0.24, 0]} />
          <meshPhysicalMaterial color={colors.systems} roughness={0.01} transmission={0.9} thickness={0.7} transparent opacity={0.6} />
        </mesh>
      );

    case "testing": // SOFTWARE TESTING: Scanning diagnostic sphere
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial color={colors.context} roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.015, 16, 1, true]} />
            <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
          </mesh>
        </group>
      );

    case "web": // WEB DESIGNING: Interactive website frame
      return (
        <mesh ref={meshRef}>
          <boxGeometry args={[0.42, 0.28, 0.02]} />
          <meshStandardMaterial color={colors.systems} roughness={0.2} metalness={0.7} wireframe />
        </mesh>
      );

    default:
      return (
        <mesh ref={meshRef}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshStandardMaterial color={colors.systems} />
        </mesh>
      );
  }
}

// ─── Scene 5: Jenga Course Blocks & Physics Components ───────────────────────

interface JengaBlockProps {
  index: number;
  courseName: string;
  isEven: boolean;
  textures: {
    sideMap: THREE.Texture;
    sideBump: THREE.Texture;
    endMap: THREE.Texture;
    endBump: THREE.Texture;
    topMap: THREE.Texture;
    topBump: THREE.Texture;
  };
  meshRef: (el: THREE.Group | null) => void;
  onPointerOver: (e: any) => void;
  onPointerOut: (e: any) => void;
  onClick: (e: any) => void;
  theme: Theme;
}

function JengaBlock({
  index,
  courseName,
  isEven,
  textures,
  meshRef,
  onPointerOver,
  onPointerOut,
  onClick,
  theme,
}: JengaBlockProps) {
  // Use a single physical wood material for the RoundedBox
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: textures.sideMap,
      bumpMap: textures.sideBump,
      bumpScale: 0.02,
      roughness: theme === "dark" ? 0.65 : 0.55,
      metalness: 0.05,
    });
  }, [textures, theme]);

  return (
    <group
      ref={meshRef}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
    >
      <RoundedBox castShadow receiveShadow args={[1.0, 0.6, 3.0]} radius={0.02} smoothness={4} material={material} />
      
      {courseName && (
        <>
          {/* Front End Face */}
          <Text
            position={[0, 0, 1.502]}
            fontSize={0.10}
            color={theme === "dark" ? "#ECE9E6" : "#2B2520"}
            maxWidth={0.9}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
          >
            {courseName}
          </Text>
          {/* Back End Face */}
          <Text
            position={[0, 0, -1.502]}
            rotation={[0, Math.PI, 0]}
            fontSize={0.10}
            color={theme === "dark" ? "#ECE9E6" : "#2B2520"}
            maxWidth={0.9}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
          >
            {courseName}
          </Text>
          {/* Right Side Face */}
          <Text
            position={[0.502, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            fontSize={0.13}
            color={theme === "dark" ? "#ECE9E6" : "#2B2520"}
            maxWidth={2.8}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
          >
            {courseName}
          </Text>
          {/* Left Side Face */}
          <Text
            position={[-0.502, 0, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            fontSize={0.13}
            color={theme === "dark" ? "#ECE9E6" : "#2B2520"}
            maxWidth={2.8}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
          >
            {courseName}
          </Text>
        </>
      )}
    </group>
  );
}

// ─── Scene 5: Jenga Physics Courses Reactor ──────────────────────────────────
function KnowledgeReactor({
  scrollRef,
  theme,
  onCourseSelect,
  onTriggerShake,
  hoveredBlockRef,
  physicsActive,
  setPhysicsActive,
}: {
  scrollRef: React.RefObject<number>;
  theme: Theme;
  onCourseSelect?: (name: string) => void;
  onTriggerShake: (force: number) => void;
  hoveredBlockRef: React.MutableRefObject<{ index: number | null; pos: THREE.Vector3 | null }>;
  physicsActive: boolean;
  setPhysicsActive: (val: boolean) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const blockMeshesRef = useRef<(THREE.Group | null)[]>([]);
  const particlesGeomRef = useRef<THREE.BufferGeometry>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const colors = PALETTES[theme];

  const [clickedBlockIndex, setClickedBlockIndex] = useState<number | null>(null);
  const [rebuilding, setRebuilding] = useState(false);

  const courses = useMemo(() => [
    "AI", "KIDS CODING", "SOFTWARE AUTOMATION", "DIGITAL MARKETING", "MEAN",
    "DEVOPS", "PROMPT ENGINEERING", "REACT NATIVE", "UI/UX", "SOFTWARE TESTING",
    "WEB DESIGNING"
  ], []);

  // 11 Levels * 3 Blocks = 33 blocks total
  const blockCourses = useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < 33; i++) {
      list.push(courses[i % courses.length]);
    }
    return list;
  }, [courses]);

  // Procedural Wood Textures Cache (Oak for Light Mode, Walnut for Dark Mode)
  const texturesData = useMemo(() => {
    const cache: Record<string, {
      sideMap: THREE.Texture;
      sideBump: THREE.Texture;
      endMap: THREE.Texture;
      endBump: THREE.Texture;
    }> = {};

    const createWoodTexture = (courseName: string, theme: Theme, type: "side" | "end" | "top") => {
      const canvas = document.createElement("canvas");
      if (type === "side") { canvas.width = 512; canvas.height = 128; }
      else if (type === "end") { canvas.width = 128; canvas.height = 128; }
      else { canvas.width = 512; canvas.height = 256; }
      
      const ctx = canvas.getContext("2d");
      if (!ctx) return new THREE.CanvasTexture(canvas);
      
      const w = canvas.width;
      const h = canvas.height;
      
      // Oak wood (Light) / Walnut wood (Dark)
      let baseColor = theme === "dark" ? "#241812" : "#E5CCA9"; 
      let grainColor1 = theme === "dark" ? "#120906" : "#CCA776";
      let grainColor2 = theme === "dark" ? "#38271E" : "#FAF2E5";
      let textColor = theme === "dark" ? "#ECE9E6" : "#2B2520";
      let textShadowColor = theme === "dark" ? "#120906" : "rgba(255,255,255,0.45)";

      // Draw wood background
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, w, h);
      
      // Horizontal wavy grain lines
      ctx.strokeStyle = grainColor1;
      ctx.lineWidth = 2.0;
      for (let i = 0; i < h; i += 16) {
        ctx.beginPath();
        let x = 0;
        let y = i + Math.random() * 6;
        ctx.moveTo(x, y);
        while (x < w) {
          x += 20;
          y += Math.sin(x * 0.015 + i) * 2.5;
          ctx.lineTo(x, y);
        }
        ctx.globalAlpha = theme === "dark" ? 0.28 : 0.22;
        ctx.stroke();
      }
      
      ctx.strokeStyle = grainColor2;
      ctx.lineWidth = 1.0;
      for (let i = 8; i < h; i += 12) {
        ctx.beginPath();
        let x = 0;
        let y = i + Math.random() * 5;
        ctx.moveTo(x, y);
        while (x < w) {
          x += 20;
          y += Math.sin(x * 0.025 + i) * 1.8;
          ctx.lineTo(x, y);
        }
        ctx.globalAlpha = theme === "dark" ? 0.18 : 0.12;
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;
      
      // Wood pores
      ctx.fillStyle = grainColor1;
      for (let i = 0; i < w * h * 0.0008; i++) {
        ctx.globalAlpha = 0.06;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1);
      }
      ctx.globalAlpha = 1.0;

      // Draw course typography
      if (courseName && type !== "top") {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        if (type === "side") {
          // Large readable text, strong contrast
          ctx.font = "bold 34px Montserrat, 'Outfit', 'Inter', system-ui, sans-serif";
          if (theme === "dark") {
            // Dark mode white engraved look with inset shadow
            ctx.fillStyle = textShadowColor;
            ctx.fillText(courseName, w / 2 - 1, h / 2 - 1);
            ctx.fillStyle = textColor;
            ctx.fillText(courseName, w / 2, h / 2);
          } else {
            // Light mode dark charcoal engraved look with bevel shadow
            ctx.fillStyle = textShadowColor;
            ctx.fillText(courseName, w / 2 + 1, h / 2 + 1.2);
            ctx.fillStyle = textColor;
            ctx.fillText(courseName, w / 2, h / 2);
          }
        } else {
          // Wrap courseName for square end faces (128x128)
          const words = courseName.split(" ");
          const longestWord = words.reduce((a, b) => a.length > b.length ? a : b, "");
          let fontSize = 15;
          if (longestWord.length <= 4) fontSize = 22;
          else if (longestWord.length <= 6) fontSize = 18;
          else if (longestWord.length <= 8) fontSize = 15;
          else fontSize = 12;
          
          ctx.font = `bold ${fontSize}px Montserrat, 'Outfit', 'Inter', system-ui, sans-serif`;
          const lineHeight = fontSize + 4;
          const totalHeight = words.length * lineHeight;
          const startY = (h - totalHeight) / 2 + lineHeight / 2;
          
          words.forEach((word, wordIdx) => {
            const yPos = startY + wordIdx * lineHeight;
            if (theme === "dark") {
              ctx.fillStyle = textShadowColor;
              ctx.fillText(word, w / 2 - 0.5, yPos - 0.5);
              ctx.fillStyle = textColor;
              ctx.fillText(word, w / 2, yPos);
            } else {
              ctx.fillStyle = textShadowColor;
              ctx.fillText(word, w / 2 + 0.5, yPos + 0.5);
              ctx.fillStyle = textColor;
              ctx.fillText(word, w / 2, yPos);
            }
          });
        }
      }
      
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };

    const createWoodBumpTexture = (courseName: string, type: "side" | "end" | "top") => {
      const canvas = document.createElement("canvas");
      if (type === "side") { canvas.width = 512; canvas.height = 128; }
      else if (type === "end") { canvas.width = 128; canvas.height = 128; }
      else { canvas.width = 512; canvas.height = 256; }
      
      const ctx = canvas.getContext("2d");
      if (!ctx) return new THREE.CanvasTexture(canvas);
      
      const w = canvas.width;
      const h = canvas.height;
      
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, w, h);
      
      ctx.strokeStyle = "#686868";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < h; i += 10) {
        ctx.beginPath();
        let x = 0;
        let y = i;
        ctx.moveTo(x, y);
        while (x < w) {
          x += 20;
          y += Math.sin(x * 0.02 + i) * 1.5;
          ctx.lineTo(x, y);
        }
        ctx.globalAlpha = 0.35;
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;
      
      if (courseName && type !== "top") {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#000000"; // Deep carve bump indent
        if (type === "side") {
          ctx.font = "bold 34px Montserrat, 'Outfit', 'Inter', system-ui, sans-serif";
          ctx.fillText(courseName, w / 2, h / 2);
        } else {
          const words = courseName.split(" ");
          const longestWord = words.reduce((a, b) => a.length > b.length ? a : b, "");
          let fontSize = 15;
          if (longestWord.length <= 4) fontSize = 22;
          else if (longestWord.length <= 6) fontSize = 18;
          else if (longestWord.length <= 8) fontSize = 15;
          else fontSize = 12;
          
          ctx.font = `bold ${fontSize}px Montserrat, 'Outfit', 'Inter', system-ui, sans-serif`;
          const lineHeight = fontSize + 4;
          const totalHeight = words.length * lineHeight;
          const startY = (h - totalHeight) / 2 + lineHeight / 2;
          
          words.forEach((word, wordIdx) => {
            const yPos = startY + wordIdx * lineHeight;
            ctx.fillText(word, w / 2, yPos);
          });
        }
      }
      
      return new THREE.CanvasTexture(canvas);
    };

    const topMap = createWoodTexture("", theme, "top");
    const topBump = createWoodBumpTexture("", "top");
    const cleanSideMap = createWoodTexture("", theme, "side");
    const cleanSideBump = createWoodBumpTexture("", "side");
    const cleanEndMap = createWoodTexture("", theme, "end");
    const cleanEndBump = createWoodBumpTexture("", "end");

    courses.forEach((course) => {
      cache[course] = {
        sideMap: createWoodTexture(course, theme, "side"),
        sideBump: createWoodBumpTexture(course, "side"),
        endMap: createWoodTexture(course, theme, "end"),
        endBump: createWoodBumpTexture(course, "end"),
      };
    });

    return { cache, topMap, topBump, cleanSideMap, cleanSideBump, cleanEndMap, cleanEndBump };
  }, [theme, courses]);

  // Authentic Stacking Positions (11 levels)
  const originalPosRot = useMemo(() => {
    const list: Array<{ pos: THREE.Vector3; rot: THREE.Quaternion; isEven: boolean }> = [];
    const thickness = 0.62; // 0.6 thickness + 0.02 gap
    const width = 1.0;
    const spacing = 0.02;

    for (let L = 0; L < 11; L++) {
      const isEven = L % 2 === 0;
      const y = -2.5 + L * thickness + thickness / 2;

      for (let i = 0; i < 3; i++) {
        const offset = (i - 1) * (width + spacing);
        const pos = new THREE.Vector3();
        const rot = new THREE.Quaternion();

        if (isEven) {
          pos.set(offset, y, 0);
          rot.setFromEuler(new THREE.Euler(0, 0, 0));
        } else {
          pos.set(0, y, offset);
          rot.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
        }
        list.push({ pos, rot, isEven });
      }
    }
    return list;
  }, []);

  const rebuildProgressRef = useRef(0);
  const collapsedPositionsRef = useRef<THREE.Vector3[]>([]);
  const collapsedQuaternionsRef = useRef<THREE.Quaternion[]>([]);
  const lastCollisionTime = useRef(0);
  const rebuildTimerRef = useRef<NodeJS.Timeout | null>(null);

  const rigidBodyRefs = useRef<(RapierRigidBody | null)[]>([]);

  useEffect(() => {
    return () => {
      if (rebuildTimerRef.current) clearTimeout(rebuildTimerRef.current);
    };
  }, []);

  const physicsActiveRef = useRef(false);
  useEffect(() => {
    physicsActiveRef.current = physicsActive;
    
    if (physicsActive && !rebuilding) {
      console.log("Physics active triggered from state/overlay");

      // Force all bodies to dynamic immediately and wake them up
      rigidBodyRefs.current.forEach((api) => {
        if (api) {
          api.setBodyType(0, true); // 0 = Dynamic
          api.wakeUp();
        }
      });

      // Apply impulses to guarantee satisfying collapse
      rigidBodyRefs.current.forEach((api, idx) => {
        if (api) {
          if (idx === clickedBlockIndex) {
            // Apply strong impulse to the clicked block
            const impulsePowerX = (Math.random() - 0.5) * 12;
            const impulsePowerZ = (Math.random() - 0.5) * 12;
            const impulsePowerY = 2.0;
            api.applyImpulse({ x: impulsePowerX, y: impulsePowerY, z: impulsePowerZ }, true);
          } else {
            // Apply small perturbing impulse to other blocks to break mathematical equilibrium
            const impulseX = (Math.random() - 0.5) * 1.5;
            const impulseY = Math.random() * 0.5;
            const impulseZ = (Math.random() - 0.5) * 1.5;
            api.applyImpulse({ x: impulseX, y: impulseY, z: impulseZ }, true);
            
            api.setAngvel({
              x: (Math.random() - 0.5) * 0.8,
              y: (Math.random() - 0.5) * 0.8,
              z: (Math.random() - 0.5) * 0.8
            }, true);
          }
        }
      });

      // Subtle initial camera shake
      onTriggerShake(0.08);

      if (rebuildTimerRef.current) clearTimeout(rebuildTimerRef.current);
      rebuildTimerRef.current = setTimeout(() => {
        startRebuild();
      }, 5000); // Rebuild after 5s
    }
  }, [physicsActive, rebuilding, clickedBlockIndex]);

  // Collisions callback (Soft dust + subtle camera shake on impact)
  const handleCollision = (idx: number, payload: any) => {
    if (!physicsActiveRef.current) return;

    const now = performance.now();
    if (now - lastCollisionTime.current < 45) return;

    const api = rigidBodyRefs.current[idx];
    if (!api) return;

    const thisVel = api.linvel();
    const otherBody = payload.other.rigidBody;
    const otherVel = otherBody ? otherBody.linvel() : { x: 0, y: 0, z: 0 };

    const relVelX = thisVel.x - otherVel.x;
    const relVelY = thisVel.y - otherVel.y;
    const relVelZ = thisVel.z - otherVel.z;
    const relativeVelocity = Math.sqrt(relVelX * relVelX + relVelY * relVelY + relVelZ * relVelZ);

    if (relativeVelocity > 0.45) {
      lastCollisionTime.current = now;

      // Play wood impact sound
      const volume = Math.min((relativeVelocity - 0.45) / 4.0, 1.0);
      playWoodImpactSound(volume);

      // Subtle natural camera shake
      const shakeVal = Math.min(relativeVelocity * 0.012, 0.08);
      if (shakeVal > 0.015) {
        onTriggerShake(shakeVal);
      }

      // Contact point for dust
      const contactPoint = new THREE.Vector3();
      if (payload.manifold) {
        try {
          const solverPoint = payload.manifold.solverContactPoint(0);
          if (solverPoint) {
            contactPoint.set(solverPoint.x, solverPoint.y, solverPoint.z);
          } else {
            const t = api.translation();
            contactPoint.set(t.x, t.y, t.z);
          }
        } catch (e) {
          const t = api.translation();
          contactPoint.set(t.x, t.y, t.z);
        }
      } else {
        const t = api.translation();
        contactPoint.set(t.x, t.y, t.z);
      }

      spawnDustParticles(contactPoint, relativeVelocity);
    }
  };

  const particlesRef = useRef<Array<{
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    size: number;
    color: string;
    opacity: number;
    life: number;
    maxLife: number;
    type: "dust";
  }>>([]);

  const spawnDustParticles = (point: THREE.Vector3, velocity: number) => {
    const count = Math.min(Math.floor(velocity * 3.5) + 3, 12);
    const newParticles = [...particlesRef.current];

    for (let i = 0; i < count; i++) {
      // Soft warm drifting dust particles
      const dustVel = new THREE.Vector3(
        (Math.random() - 0.5) * 1.6,
        (Math.random() * 0.8) + 0.25,
        (Math.random() - 0.5) * 1.6
      );
      newParticles.push({
        pos: point.clone(),
        vel: dustVel,
        size: 0.2 + Math.random() * 0.3,
        color: theme === "dark" ? "#443932" : "#D2BA96", // amber gray dust / warm oak dust
        opacity: theme === "dark" ? 0.35 : 0.45,
        life: 1.4 + Math.random() * 1.2,
        maxLife: 2.6,
        type: "dust",
      });
    }

    if (newParticles.length > 180) {
      newParticles.splice(0, newParticles.length - 180);
    }
    particlesRef.current = newParticles;
  };

  // Click -> Natural Gravity Collapse (No hover effects, no aggressive motion)
  const handleBlockClick = (idx: number, name: string) => {
    if (physicsActive || rebuilding) return;

    console.log("Block clicked:", name);
    setClickedBlockIndex(idx);
    if (onCourseSelect) onCourseSelect(name);

    setPhysicsActive(true);
  };

  const startRebuild = () => {
    const positions: THREE.Vector3[] = [];
    const quaternions: THREE.Quaternion[] = [];
    
    rigidBodyRefs.current.forEach((api) => {
      if (api) {
        const t = api.translation();
        const q = api.rotation();
        positions.push(new THREE.Vector3(t.x, t.y, t.z));
        quaternions.push(new THREE.Quaternion(q.x, q.y, q.z, q.w));
        
        api.setBodyType(1, true); // 1 = Fixed
        api.setLinvel({ x: 0, y: 0, z: 0 }, true);
        api.setAngvel({ x: 0, y: 0, z: 0 }, true);
      } else {
        positions.push(new THREE.Vector3());
        quaternions.push(new THREE.Quaternion());
      }
    });

    collapsedPositionsRef.current = positions;
    collapsedQuaternionsRef.current = quaternions;
    rebuildProgressRef.current = 0.0;
    setPhysicsActive(false);
    setRebuilding(true);
  };

  useFrame((state, delta) => {
    const progress = scrollRef.current ?? 0;

    if (groupRef.current) {
      const { active, t } = getSceneState(progress, 0.5, 0.65);
      groupRef.current.visible = active;
      if (active) {
        const fadeIn = THREE.MathUtils.smoothstep(t, 0.0, 0.15);
        const fadeOut = THREE.MathUtils.smoothstep(1.0 - t, 0.0, 0.15);
        groupRef.current.scale.setScalar(Math.min(fadeIn, fadeOut));
      }
    }

    // Kinematic rebuild animation (levitating blocks back)
    if (rebuilding) {
      rebuildProgressRef.current += delta * 0.45; // levitation speed
      if (rebuildProgressRef.current >= 1.0) {
        rebuildProgressRef.current = 1.0;
        setRebuilding(false);
        setClickedBlockIndex(null);
        rigidBodyRefs.current.forEach((api, idx) => {
          if (api) {
            const orig = originalPosRot[idx];
            api.setTranslation(orig.pos, true);
            api.setRotation(orig.rot, true);
            api.setLinvel({ x: 0, y: 0, z: 0 }, true);
            api.setAngvel({ x: 0, y: 0, z: 0 }, true);
          }
        });
      } else {
        const t = rebuildProgressRef.current;
        const easeT = t * t * (3 - 2 * t);

        rigidBodyRefs.current.forEach((api, idx) => {
          if (api) {
            const startP = collapsedPositionsRef.current[idx] || originalPosRot[idx].pos;
            const startQ = collapsedQuaternionsRef.current[idx] || originalPosRot[idx].rot;
            const targetP = originalPosRot[idx].pos;
            const targetQ = originalPosRot[idx].rot;

            const currentP = new THREE.Vector3().lerpVectors(startP, targetP, easeT);
            currentP.y += Math.sin(easeT * Math.PI) * 2.5;

            const currentQ = startQ.clone().slerp(targetQ, easeT);

            api.setTranslation(currentP, true);
            api.setRotation(currentQ, true);
          }
        });
      }
    }

    // Update soft dust particles
    if (particlesGeomRef.current) {
      const geom = particlesGeomRef.current;
      const posAttr = geom.getAttribute("position") as THREE.BufferAttribute;
      const colorAttr = geom.getAttribute("color") as THREE.BufferAttribute;

      if (posAttr && colorAttr) {
        const posArr = posAttr.array as Float32Array;
        const colorArr = colorAttr.array as Float32Array;

        const updatedParticles = particlesRef.current.map(p => {
          p.vel.multiplyScalar(0.95); // slow drift
          p.pos.addScaledVector(p.vel, delta);
          p.life -= delta;
          p.opacity = Math.max(0, p.life / p.maxLife);
          return p;
        }).filter(p => p.life > 0);

        particlesRef.current = updatedParticles;

        let ptr = 0;
        const cDust = new THREE.Color(theme === "dark" ? "#3A302A" : "#D2BA96");

        for (let i = 0; i < 250; i++) {
          if (i < updatedParticles.length) {
            const p = updatedParticles[i];
            posArr[ptr] = p.pos.x;
            posArr[ptr + 1] = p.pos.y;
            posArr[ptr + 2] = p.pos.z;

            colorArr[ptr] = cDust.r * p.opacity;
            colorArr[ptr + 1] = cDust.g * p.opacity;
            colorArr[ptr + 2] = cDust.b * p.opacity;
          } else {
            posArr[ptr] = 999;
            posArr[ptr + 1] = 999;
            posArr[ptr + 2] = 999;
            colorArr[ptr] = 0;
            colorArr[ptr + 1] = 0;
            colorArr[ptr + 2] = 0;
          }
          ptr += 3;
        }
        posAttr.needsUpdate = true;
        colorAttr.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={groupRef} name="KnowledgeReactor">
      <Physics gravity={[0, -9.8, 0]}>
        {/* Premium circular museum pedestal and large ground floor */}
        <RigidBody type="fixed" position={[0, -2.6, 0]} colliders={false}>
          <CuboidCollider args={[40, 0.1, 40]} position={[0, 0, 0]} />
          <mesh receiveShadow castShadow>
            <cylinderGeometry args={[2.5, 2.65, 0.2, 64]} />
            <meshStandardMaterial
              color={theme === "dark" ? "#101010" : "#EAE5DC"}
              roughness={0.7}
              metalness={0.05}
            />
          </mesh>
        </RigidBody>

        {/* Jenga blocks */}
        {blockCourses.map((name, idx) => {
          const orig = originalPosRot[idx];
          const isCenter = (idx % 3) === 1;
          const blockName = isCenter ? name : "";
          
          const cacheData = isCenter ? (texturesData.cache[name] || {
            sideMap: texturesData.cleanSideMap, sideBump: texturesData.cleanSideBump,
            endMap: texturesData.cleanEndMap, endBump: texturesData.cleanEndBump,
          }) : {
            sideMap: texturesData.cleanSideMap, sideBump: texturesData.cleanSideBump,
            endMap: texturesData.cleanEndMap, endBump: texturesData.cleanEndBump,
          };
          
          const blockTextures = {
            ...cacheData,
            topMap: texturesData.topMap,
            topBump: texturesData.topBump,
          };

          return (
            <RigidBody
              key={idx}
              ref={(el) => {
                rigidBodyRefs.current[idx] = el;
              }}
              type={physicsActive ? "dynamic" : "fixed"}
              position={[orig.pos.x, orig.pos.y, orig.pos.z]}
              quaternion={[orig.rot.x, orig.rot.y, orig.rot.z, orig.rot.w]}
              colliders={false}
              ccd={true}
              onCollisionEnter={(payload) => handleCollision(idx, payload)}
            >
              <CuboidCollider args={[0.5, 0.3, 1.5]} />
              <JengaBlock
                index={idx}
                courseName={blockName}
                isEven={orig.isEven}
                textures={blockTextures}
                theme={theme}
                meshRef={(el) => {
                  blockMeshesRef.current[idx] = el;
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  document.body.classList.add("hovering-link");
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  document.body.classList.remove("hovering-link");
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleBlockClick(idx, name);
                }}
              />
            </RigidBody>
          );
        })}
      </Physics>

      {/* Soft dust particles */}
      <points>
        <bufferGeometry ref={particlesGeomRef}>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(250 * 3), 3]} />
          <bufferAttribute attach="attributes-color" args={[new Float32Array(250 * 3), 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.24}
          vertexColors
          transparent
          opacity={theme === "dark" ? 0.4 : 0.6}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </points>
    </group>
  );
}

// ─── Scene 6: Floating Project Worlds (Bubbles & flythrough) ─────────────────
function ProjectUniverses({
  scrollRef,
  scrollProgress,
  theme,
}: {
  scrollRef: React.RefObject<number>;
  scrollProgress: number;
  theme: Theme;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const colors = PALETTES[theme];

  // Coordinates of micro-universes
  const projectCoords = useMemo(() => [
    { name: "Kenya Platform", pos: new THREE.Vector3(-8, 3, -15), desc: "Comprehensive government telemetry portal.", img: "/image/webp/ezgif-frame-015.webp" },
    { name: "Suprabhaadam Portal", pos: new THREE.Vector3(8, -2, -30), desc: "High-scale real-time publishing dashboard.", img: "/image/webp/ezgif-frame-030.webp" },
    { name: "Mars Explorer HUD", pos: new THREE.Vector3(-4, -4, -45), desc: "Interactive robotics navigation simulator.", img: "/image/webp/ezgif-frame-045.webp" },
  ], []);

  const textures = useMemo(() => {
    return projectCoords.map(p => new THREE.TextureLoader().load(p.img));
  }, [projectCoords]);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    if (groupRef.current) {
      // Visible during Scene 6 projects travel range
      const active = progress > 0.65 && progress <= 0.8;
      groupRef.current.visible = active;
    }
  });

  return (
    <group ref={groupRef} name="ProjectUniverses">
      {projectCoords.map((p, idx) => (
        <group key={idx} position={p.pos}>
          {/* Glass Bubble Outer Shell */}
          <mesh frustumCulled={false}>
            <sphereGeometry args={[2.5, 32, 32]} />
            <meshPhysicalMaterial
              color={colors.bg}
              roughness={0.02}
              metalness={0.1}
              transmission={0.9}
              thickness={0.8}
              transparent
              opacity={0.18}
            />
          </mesh>

          {/* Holographic Border Ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
            <torusGeometry args={[2.51, 0.012, 4, 64]} />
            <meshBasicMaterial color={colors.systems} transparent opacity={0.4} />
          </mesh>

          {/* Floating Screenshot inside the bubble */}
          <mesh position={[0, 0, -0.05]} frustumCulled={false}>
            <planeGeometry args={[2.8, 1.8]} />
            <meshBasicMaterial map={textures[idx]} transparent opacity={0.85} toneMapped={false} />
          </mesh>

          {/* Interactive Info card in space */}
        </group>
      ))}
    </group>
  );
}

// ─── Scene 7: Why Choose Semikolen (Celestial Merging) ────────────────────────
function CelestialMerge({ scrollRef, theme }: { scrollRef: React.RefObject<number>; theme: Theme }) {
  const groupRef = useRef<THREE.Group>(null);
  const shapesRef = useRef<(THREE.Group | null)[]>([]);
  const colors = PALETTES[theme];

  const celestials = useMemo(() => [
    { title: "EXPERTISE", type: "crystal", desc: "Decades of combined engineering history." },
    { title: "INNOVATION", type: "torus", desc: "Adopting emerging technologies constantly." },
    { title: "COMMUNITY", type: "rings", desc: "Collaborative growth and lifetime learning." },
  ], []);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    const time = state.clock.getElapsedTime();

    if (groupRef.current) {
      const active = progress > 0.8 && progress <= 0.9;
      groupRef.current.visible = active;
      if (active) {
        const t = (progress - 0.8) / 0.1;
        
        // Gravity pulls them into coordinates [0, 0, 0] (merging)
        const radius = THREE.MathUtils.lerp(4.5, 0.0, t);
        const spinSpeed = time * 0.4 + t * 5;

        shapesRef.current.forEach((shape, idx) => {
          if (!shape) return;
          const angle = spinSpeed + (idx * Math.PI * 2) / 3;
          shape.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle * 2.0) * radius * 0.25,
            Math.sin(angle) * radius
          );
          shape.rotation.x = time * 0.5 + idx;
          shape.rotation.y = time * 0.6 + idx;
        });
      }
    }
  });

  return (
    <group ref={groupRef} name="CelestialMerge">
      {celestials.map((c, idx) => (
        <group key={idx} ref={(el) => { shapesRef.current[idx] = el; }}>
          {c.type === "crystal" && (
            <mesh frustumCulled={false}>
              <icosahedronGeometry args={[0.7, 0]} />
              <meshStandardMaterial color={colors.systems} roughness={0.1} metalness={0.9} emissive={colors.systems} emissiveIntensity={0.3} wireframe />
            </mesh>
          )}
          {c.type === "torus" && (
            <mesh frustumCulled={false}>
              <torusGeometry args={[0.5, 0.16, 8, 24]} />
              <meshStandardMaterial color={colors.futures} roughness={0.15} metalness={0.8} emissive={colors.futures} emissiveIntensity={0.2} wireframe />
            </mesh>
          )}
          {c.type === "rings" && (
            <group>
              <mesh rotation={[Math.PI / 4, 0, 0]} frustumCulled={false}>
                <torusGeometry args={[0.6, 0.02, 4, 24]} />
                <meshBasicMaterial color={colors.context} />
              </mesh>
              <mesh rotation={[-Math.PI / 4, Math.PI / 2, 0]} frustumCulled={false}>
                <torusGeometry args={[0.6, 0.02, 4, 24]} />
                <meshBasicMaterial color={colors.systems} />
              </mesh>
            </group>
          )}

          <Text position={[0, 0.9, 0]} fontSize={0.16} color="#ffffff" font={MONO_FONT}>
            {c.title}
          </Text>
          <Text position={[0, -0.9, 0]} fontSize={0.10} color={colors.systems} font={MONO_FONT} maxWidth={1.8} textAlign="center">
            {c.desc}
          </Text>
        </group>
      ))}
    </group>
  );
}

// ─── Scene 8: Contact Portal & Volumetric Social gateways ────────────────────
function ContactConsole({
  scrollRef,
  theme,
  onSocialRedirect,
}: {
  scrollRef: React.RefObject<number>;
  theme: Theme;
  onSocialRedirect: (platform: string) => void;
}) {
  // Completely simplified to render nothing in the WebGL scene as requested,
  // creating a clean minimal layout in the DOM instead.
  return null;
}

// ─── Morphing 18,000-Particle System Component (GPU Shader) ──────────────────
function EvolvingParticles({
  scrollRef,
  theme,
  socialBurst,
}: {
  scrollRef: React.RefObject<number>;
  theme: Theme;
  socialBurst: { platform: string; trigger: number } | null;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const particleCount = 18000;
  
  const lastTriggerRef = useRef(0);
  const burstStartTimeRef = useRef(-999);

  // Compute coordinate targets for all 8 stages on GPU vertex attributes
  const targets = useMemo(() => {
    const arr = Array.from({ length: 8 }, () => new Float32Array(particleCount * 3));

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;

      // 1. Core Nebula Semicolon distribution
      if (i < 6000) {
        // Dot sphere at [0, 0.8, 0]
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const r = Math.random() * 0.55;
        arr[0][i3] = r * Math.sin(phi) * Math.cos(theta);
        arr[0][i3 + 1] = 0.8 + r * Math.sin(phi) * Math.sin(theta);
        arr[0][i3 + 2] = r * Math.cos(phi);
      } else if (i < 12000) {
        // Comma curve at [0, -0.8, 0]
        const t = (i - 6000) / 6000;
        const angle = t * Math.PI * 0.75;
        const r = 0.55;
        arr[0][i3] = Math.sin(angle) * r - t * 0.25;
        arr[0][i3 + 1] = -0.8 - Math.cos(angle) * r;
        arr[0][i3 + 2] = (Math.random() - 0.5) * 0.15;
      } else {
        // Ambient dust cloud ring
        const angle = Math.random() * Math.PI * 2;
        const radius = 2.5 + Math.random() * 3.5;
        arr[0][i3] = radius * Math.cos(angle);
        arr[0][i3 + 1] = (Math.random() - 0.5) * 1.5;
        arr[0][i3 + 2] = radius * Math.sin(angle);
      }

      // 2. Systems Stream columns
      const sGroup = i % 3;
      if (sGroup === 0) {
        // Systems stream flowing left-back
        const t = Math.random();
        arr[1][i3] = -t * 6.0;
        arr[1][i3 + 1] = t * 1.5 - 0.5;
        arr[1][i3 + 2] = -t * 9.0;
      } else if (sGroup === 1) {
        // Futures stream flowing right-front
        const t = Math.random();
        arr[1][i3] = t * 7.0;
        arr[1][i3 + 1] = -t * 0.8;
        arr[1][i3 + 2] = -t * 8.5;
      } else {
        // Context stream flowing down
        const t = Math.random();
        arr[1][i3] = Math.sin(t * 10.0) * 0.5;
        arr[1][i3 + 1] = -t * 4.5;
        arr[1][i3 + 2] = -t * 9.0;
      }

      // 3. .io digital city skyscraper outlines
      const bIdx = i % 8;
      const bHeight = 2.0 + bIdx * 0.5;
      const bRadius = 0.5 + Math.random() * 0.5;
      const angle = Math.random() * Math.PI * 2;
      arr[2][i3] = ((bIdx % 3) - 1) * 4.0 + bRadius * Math.cos(angle);
      arr[2][i3 + 1] = -2.5 + Math.random() * bHeight;
      arr[2][i3 + 2] = -12 - Math.floor(bIdx / 3) * 6.0 + bRadius * Math.sin(angle);

      // 4. Neural Network Spherical Clouds around nodes
      const nIdx = i % 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = 0.4 + Math.random() * 0.5;
      // Coordinates derived from nodes
      const nodeX = ((nIdx % 5) - 2.0) * 2.8;
      const nodeY = ((Math.floor(nIdx / 5) % 3) - 1.0) * 2.2;
      const nodeZ = -8 - Math.floor(nIdx / 15) * 5.0;

      arr[3][i3] = nodeX + r * Math.sin(phi) * Math.cos(theta);
      arr[3][i3 + 1] = nodeY + r * Math.sin(phi) * Math.sin(theta);
      arr[3][i3 + 2] = nodeZ + r * Math.cos(phi);

      // 5. .org educational schematic grid lines
      arr[4][i3] = ((i % 40) - 20) * 0.35;
      arr[4][i3 + 1] = -2.0 + (Math.floor(i / 40) % 2) * 2.5;
      arr[4][i3 + 2] = -5.0 - (Math.floor(i / 160) % 20) * 0.5;

      // 6. Courses Reactor Orbit Rings
      const ringIdx = i % 3;
      const rRadius = 2.0 + ringIdx * 1.0;
      const rAngle = Math.random() * Math.PI * 2;
      arr[5][i3] = rRadius * Math.cos(rAngle);
      arr[5][i3 + 1] = (Math.random() - 0.5) * 0.15;
      arr[5][i3 + 2] = rRadius * Math.sin(rAngle);

      // 7. Celestial Spherical clusters merging
      const shapeIdx = i % 3;
      const centerPos = [
        new THREE.Vector3(-3.5, 0, 0),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(3.5, 0, 0),
      ];
      const sTheta = Math.random() * Math.PI * 2;
      const sPhi = Math.acos(Math.random() * 2 - 1);
      const sRadius = 0.3 + Math.random() * 0.65;
      arr[6][i3] = centerPos[shapeIdx].x + sRadius * Math.sin(sPhi) * Math.cos(sTheta);
      arr[6][i3 + 1] = centerPos[shapeIdx].y + sRadius * Math.sin(sPhi) * Math.sin(sTheta);
      arr[6][i3 + 2] = centerPos[shapeIdx].z + sRadius * Math.cos(sPhi);

      // 8. Minimal premium stardust field (calm drifting stars)
      arr[7][i3] = (Math.random() - 0.5) * 16.0;
      arr[7][i3 + 1] = (Math.random() - 0.5) * 10.0;
      arr[7][i3 + 2] = -5.0 + (Math.random() - 0.5) * 6.0;
    }
    return arr;
  }, []);

  const [positions, speeds] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const sp = new Float32Array(particleCount);
    for (let i = 0; i < particleCount * 3; i++) pos[i] = targets[0][i];
    for (let i = 0; i < particleCount; i++) sp[i] = 0.1 + Math.random() * 0.9;
    return [pos, sp];
  }, [targets]);

  // Create customized GPU shader material
  const particleMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uBurst: { value: 1.0 },
        uColor: { value: new THREE.Color(theme === "dark" ? "#7CA7FF" : "#A67B5B") },
      },
      vertexShader: `
        attribute vec3 aPos0;
        attribute vec3 aPos1;
        attribute vec3 aPos2;
        attribute vec3 aPos3;
        attribute vec3 aPos4;
        attribute vec3 aPos5;
        attribute vec3 aPos6;
        attribute vec3 aPos7;

        uniform float uProgress; // 0.0 to 1.0
        uniform float uTime;
        uniform float uBurst;

        varying vec3 vPosition;

        void main() {
          // progress maps from 0.0 to 7.0 representing the segments
          float prog = uProgress * 7.0;
          int segment = int(floor(prog));
          float localT = fract(prog);
          if (segment == 6) {
            localT = min(1.0, localT * 4.0);
          }
          
          vec3 pStart = vec3(0.0);
          vec3 pEnd = vec3(0.0);
          
          // Attributes can't be indexed dynamically in GLSL compile-time, so we branch:
          if (segment == 0) { pStart = aPos0; pEnd = aPos1; }
          else if (segment == 1) { pStart = aPos1; pEnd = aPos2; }
          else if (segment == 2) { pStart = aPos2; pEnd = aPos3; }
          else if (segment == 3) { pStart = aPos3; pEnd = aPos4; }
          else if (segment == 4) { pStart = aPos4; pEnd = aPos5; }
          else if (segment == 5) { pStart = aPos5; pEnd = aPos6; }
          else { pStart = aPos6; pEnd = aPos7; }
          
          // Celestial explosion during Scene 7 Collision (segment 6)
          if (segment == 6 && localT > 0.8 && localT < 1.0) {
            float explodeFactor = sin((localT - 0.8) * 3.14159 * 5.0) * 6.0;
            pStart += aPos6 * explodeFactor;
            pEnd += aPos7 * explodeFactor;
          }
          
          vec3 pos = mix(pStart, pEnd, localT);
          
          // Noise turbulence
          float idx = float(gl_VertexID);
          float nX = sin(uTime * 1.5 + pos.y * 2.0 + idx * 0.1) * 0.06 * uBurst;
          float nY = cos(uTime * 1.35 + pos.x * 2.0 + idx * 0.15) * 0.06 * uBurst;
          float nZ = sin(uTime * 1.95 + pos.z * 2.0 + idx * 0.2) * 0.06 * uBurst;
          
          pos += vec3(nX, nY, nZ);
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          
          // Size attenuation
          gl_PointSize = (16.0 / -mvPosition.z) * uBurst;
          vPosition = pos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        
        void main() {
          vec2 circ = gl_PointCoord - vec2(0.5);
          float dist = length(circ);
          if (dist > 0.5) discard;
          
          float alpha = smoothstep(0.5, 0.1, dist) * 0.8;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, [theme]);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const progress = scrollRef.current ?? 0;

    particleMaterial.uniforms.uTime.value = time;
    particleMaterial.uniforms.uProgress.value = progress;

    // Trigger local particle burst logic on social platform clicks
    let burstVal = 1.0;
    if (socialBurst) {
      if (socialBurst.trigger !== lastTriggerRef.current) {
        lastTriggerRef.current = socialBurst.trigger;
        burstStartTimeRef.current = time;
      }
      const elapsed = time - burstStartTimeRef.current;
      if (elapsed < 1.5) {
        // Oscillating burst magnitude
        burstVal = 1.0 + Math.sin(elapsed * Math.PI) * 4.5;
      }
    }
    particleMaterial.uniforms.uBurst.value = burstVal;
  });

  return (
    <points ref={pointsRef} material={particleMaterial} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aPos0" args={[targets[0], 3]} />
        <bufferAttribute attach="attributes-aPos1" args={[targets[1], 3]} />
        <bufferAttribute attach="attributes-aPos2" args={[targets[2], 3]} />
        <bufferAttribute attach="attributes-aPos3" args={[targets[3], 3]} />
        <bufferAttribute attach="attributes-aPos4" args={[targets[4], 3]} />
        <bufferAttribute attach="attributes-aPos5" args={[targets[5], 3]} />
        <bufferAttribute attach="attributes-aPos6" args={[targets[6], 3]} />
        <bufferAttribute attach="attributes-aPos7" args={[targets[7], 3]} />
      </bufferGeometry>
    </points>
  );
}

// ─── Camera Controller Path Mapper ───────────────────────────────────────────
function CameraPathController({
  scrollRef,
  socialBurst,
  mouseRef,
  hoveredBlockRef,
  shakeTrigger,
}: {
  scrollRef: React.RefObject<number>;
  socialBurst: { platform: string; trigger: number } | null;
  mouseRef: React.RefObject<{ x: number; y: number }>;
  hoveredBlockRef: React.MutableRefObject<{ index: number | null; pos: THREE.Vector3 | null }>;
  shakeTrigger: { id: number; force: number } | null;
}) {
  const { camera } = useThree();
  const lastTriggerRef = useRef(0);
  const clickTimeRef = useRef(-999);
  const lastShakeId = useRef(0);
  const localShakeForce = useRef(0);

  useFrame((state) => {
    const progress = scrollRef.current ?? 0;
    const time = state.clock.getElapsedTime();
    const pointer = mouseRef.current;

    let targetPos = new THREE.Vector3(0, 0, 15);
    let targetLook = new THREE.Vector3(0, 0, 0);

    // Dynamic flight coordinates based on scroll progress
    if (progress <= 0.12) {
      // Scene 1: About
      const t = progress / 0.12;
      targetPos.set(0, 0, 15 - t * 3);
      targetLook.set(0, 0, 0);
    } else if (progress <= 0.25) {
      // Scene 2: .io Software City
      const t = (progress - 0.12) / 0.13;
      targetPos.set(
        THREE.MathUtils.lerp(0, -6, t),
        THREE.MathUtils.lerp(0, -1, t),
        THREE.MathUtils.lerp(12, 8, t)
      );
      targetLook.set(-2, 0, -5);
    } else if (progress <= 0.38) {
      // Scene 3: .ai Neural Network
      const t = (progress - 0.25) / 0.13;
      targetPos.set(
        THREE.MathUtils.lerp(-6, 0, t),
        THREE.MathUtils.lerp(-1, 3, t),
        THREE.MathUtils.lerp(8, 10, t)
      );
      targetLook.set(0, 0, 0);
    } else if (progress <= 0.50) {
      // Scene 4: .org Robotics Labs
      const t = (progress - 0.38) / 0.12;
      targetPos.set(
        THREE.MathUtils.lerp(0, -5, t),
        THREE.MathUtils.lerp(3, -2, t),
        THREE.MathUtils.lerp(10, 11, t)
      );
      targetLook.set(0, 0, -5);
    } else if (progress <= 0.65) {
      // Scene 5: Courses Jenga Tower
      const t = (progress - 0.50) / 0.15;
      
      // Extremely slow orbital rotation over time for premium museum presentation
      const orbitSpeed = 0.012;
      const orbitAngle = time * orbitSpeed;
      
      // Stable dimensions
      const radius = THREE.MathUtils.lerp(12.0, 12.8, t);
      const height = THREE.MathUtils.lerp(0.8, 1.4, t);
      
      const orbitX = Math.sin(orbitAngle) * radius;
      const orbitZ = Math.cos(orbitAngle) * radius;

      targetPos.set(
        THREE.MathUtils.lerp(-5, orbitX, t),
        THREE.MathUtils.lerp(-2, height, t),
        THREE.MathUtils.lerp(11, orbitZ, t)
      );
      targetLook.set(0, 0.5, 0);
    } else if (progress <= 0.80) {
      // Scene 6: Project universes travel (Flying straight through spheres)
      const t = (progress - 0.65) / 0.15;
      if (t < 0.33) {
        const st = t / 0.33;
        targetPos.set(THREE.MathUtils.lerp(0, -8, st), THREE.MathUtils.lerp(1.5, 3, st), THREE.MathUtils.lerp(13, 8, st));
        targetLook.set(-8, 3, -15);
      } else if (t < 0.66) {
        const st = (t - 0.33) / 0.33;
        targetPos.set(THREE.MathUtils.lerp(-8, 8, st), THREE.MathUtils.lerp(3, -2, st), THREE.MathUtils.lerp(8, 4, st));
        targetLook.set(8, -2, -30);
      } else {
        const st = (t - 0.66) / 0.34;
        targetPos.set(THREE.MathUtils.lerp(8, -4, st), THREE.MathUtils.lerp(-2, -4, st), THREE.MathUtils.lerp(4, 2, st));
        targetLook.set(-4, -4, -45);
      }
    } else if (progress <= 0.90) {
      // Scene 7: Celestial Gravitational Merge
      const t = (progress - 0.80) / 0.10;
      targetPos.set(0, 0, THREE.MathUtils.lerp(14, 12, t));
      targetLook.set(0, 0, 0);
    } else {
      // Scene 8: Contact Portal Event Horizon
      const t = (progress - 0.90) / 0.10;
      targetPos.set(0, 0, THREE.MathUtils.lerp(12, 6.5, t));
      targetLook.set(0, 0, 0);
    }

    // No aggressive hover target zoom as per simplified showcase design

    // Decay camera shake
    if (shakeTrigger && shakeTrigger.id !== lastShakeId.current) {
      lastShakeId.current = shakeTrigger.id;
      localShakeForce.current = shakeTrigger.force;
    }
    localShakeForce.current *= 0.93;
    if (localShakeForce.current > 0.005) {
      const s = localShakeForce.current;
      targetPos.x += (Math.random() - 0.5) * s;
      targetPos.y += (Math.random() - 0.5) * s;
      targetPos.z += (Math.random() - 0.5) * s;
    }

    // Warp camera effect on social portal clicks
    if (socialBurst) {
      if (socialBurst.trigger !== lastTriggerRef.current) {
        lastTriggerRef.current = socialBurst.trigger;
        clickTimeRef.current = time;
      }
      const elapsed = time - clickTimeRef.current;
      if (elapsed < 1.5) {
        // Fast forward camera coordinates temporarily
        targetPos.z -= Math.sin(elapsed * Math.PI) * 4.0;
      }
    }

    // Subtle parallax offset based on pointer coordinates (disabled)

    camera.position.lerp(targetPos, 0.06);

    const currentLook = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
    currentLook.lerp(targetLook, 0.06);
    camera.lookAt(currentLook);
  });

  return null;
}

// ─── Immersive 2D Telemetry Cursor & Particles System ────────────────────────
function Interactive2DCursor({ theme }: { theme: Theme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mouse physics states
  const mouse = useRef({ x: 0, y: 0 });
  const cursor = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const ring = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const scale = useRef(1.0);
  const rotation = useRef(0);
  
  // Trail coordinates history
  const maxPoints = 25;
  const trail = useRef<Array<{ x: number; y: number }>>([]);

  // Spark particles
  const sparks = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
    size: number;
  }>>([]);

  // Ripples overlay
  const ripples = useRef<Array<{
    x: number;
    y: number;
    radius: number;
    maxRadius: number;
    life: number;
    color: string;
  }>>([]);

  useEffect(() => {
    // 1. Mouse move tracker
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = e.clientX;
      mouse.current.y = e.clientY;
    };
    window.addEventListener("mousemove", handleMouseMove);

    // 2. Canvas resize handler
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Initial positions
    mouse.current.x = window.innerWidth / 2;
    mouse.current.y = window.innerHeight / 2;
    cursor.current.x = mouse.current.x;
    cursor.current.y = mouse.current.y;
    ring.current.x = mouse.current.x;
    ring.current.y = mouse.current.y;

    for (let i = 0; i < maxPoints; i++) {
      trail.current.push({ x: mouse.current.x, y: mouse.current.y });
    }

    const handleMouseDown = () => {
      scale.current = 0.5; // compress slightly
      
      // Emit particle sparks on click
      for (let i = 0; i < 12; i++) {
        const platformColors = theme === "dark" ? ["#7CA7FF", "#4F6CC5"] : ["#A67B5B", "#C89F7A"];
        const color = platformColors[Math.floor(Math.random() * platformColors.length)];
        sparks.current.push({
          x: mouse.current.x,
          y: mouse.current.y,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          life: 1.0,
          color,
          size: 2.0 + Math.random() * 3.0,
        });
      }
    };

    const handleMouseUp = () => {
      scale.current = 2.2; // expand rapidly
      
      // Trigger visual ripple on click release
      const activeColor = theme === "dark" ? "#7CA7FF" : "#A67B5B";
      ripples.current.push({
        x: mouse.current.x,
        y: mouse.current.y,
        radius: 6,
        maxRadius: 55,
        life: 1.0,
        color: activeColor,
      });
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);

    let animId: number;

    // 3. Render loop
    const tick = () => {
      animId = requestAnimationFrame(tick);

      // Clear canvas
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Spring physics for cursor
      const dx = mouse.current.x - cursor.current.x;
      const dy = mouse.current.y - cursor.current.y;
      cursor.current.vx += dx * 0.22;
      cursor.current.vy += dy * 0.22;
      cursor.current.vx *= 0.70; // damping
      cursor.current.vy *= 0.70;
      cursor.current.x += cursor.current.vx;
      cursor.current.y += cursor.current.vy;

      const cursorSpeed = Math.sqrt(cursor.current.vx * cursor.current.vx + cursor.current.vy * cursor.current.vy);

      // Magnet Attraction Check: check if hovering over social icons
      const hoveredElement = document.elementFromPoint(mouse.current.x, mouse.current.y);
      let targetX = cursor.current.x;
      let targetY = cursor.current.y;
      let targetScale = 1.0;
      let isMagnet = false;

      const isHovering = document.body.classList.contains("hovering-link");
      
      if (isHovering && hoveredElement) {
        targetScale = 1.6;
        const socialLink = hoveredElement.closest('a') || hoveredElement.closest('button');
        if (socialLink && (
          socialLink.className.includes("premiumSocialLogoLink") ||
          socialLink.getAttribute('aria-label') === 'Instagram' || 
          socialLink.getAttribute('aria-label') === 'LinkedIn' || 
          socialLink.getAttribute('aria-label') === 'X'
        )) {
          const rect = socialLink.getBoundingClientRect();
          targetX = rect.left + rect.width / 2;
          targetY = rect.top + rect.height / 2;
          targetScale = 1.8;
          isMagnet = true;
        }
      }

      // Spring physics for ring (snaps to social link center if magnet is active)
      const destX = isMagnet ? targetX : cursor.current.x;
      const destY = isMagnet ? targetY : cursor.current.y;

      const rdx = destX - ring.current.x;
      const rdy = destY - ring.current.y;
      ring.current.vx += rdx * (isMagnet ? 0.25 : 0.12);
      ring.current.vy += rdy * (isMagnet ? 0.25 : 0.12);
      ring.current.vx *= (isMagnet ? 0.65 : 0.74); // damping
      ring.current.vy *= (isMagnet ? 0.65 : 0.74);
      ring.current.x += ring.current.vx;
      ring.current.y += ring.current.vy;

      // Update trail points
      trail.current.unshift({ x: cursor.current.x, y: cursor.current.y });
      if (trail.current.length > maxPoints) {
        trail.current.pop();
      }

      // Scale transition
      scale.current += (targetScale - scale.current) * 0.15;

      // Update rotation (ring accelerates with speed)
      rotation.current += (isHovering ? 0.04 : 0.02) + cursorSpeed * 0.005;

      // Emit spark particles on rapid movement
      if (cursorSpeed > 4.5 && sparks.current.length < 50) {
        const platformColors = theme === "dark" ? ["#7CA7FF", "#4F6CC5"] : ["#A67B5B", "#C89F7A"];
        const color = platformColors[Math.floor(Math.random() * platformColors.length)];
        
        sparks.current.push({
          x: ring.current.x + (Math.random() - 0.5) * 10,
          y: ring.current.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 3 + cursor.current.vx * 0.25,
          vy: (Math.random() - 0.5) * 3 + cursor.current.vy * 0.25,
          life: 1.0,
          color,
          size: 1.5 + Math.random() * 2.0,
        });
      }

      // Colors configuration
      const activeColor = theme === "dark" ? "#7CA7FF" : "#A67B5B"; // System color
      const secondaryColor = theme === "dark" ? "#4F6CC5" : "#C89F7A"; // Futures color

      // A. DRAW GLOWING TRAIL LINE
      if (trail.current.length > 1) {
        ctx.save();
        // Set neon shadow glow (glow increases with speed)
        ctx.shadowBlur = (isHovering ? 20 : 12) + Math.min(cursorSpeed * 2.0, 15);
        ctx.shadowColor = activeColor;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let i = 0; i < trail.current.length - 1; i++) {
          const p1 = trail.current[i];
          const p2 = trail.current[i + 1];
          const progress = i / (trail.current.length - 1);
          
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = activeColor;
          ctx.globalAlpha = (1.0 - progress) * (isHovering ? 0.95 : 0.85);
          ctx.lineWidth = ((isHovering ? 4.5 : 3.5) + Math.min(cursorSpeed * 0.3, 3.0)) * (1.0 - progress);
          ctx.stroke();
        }
        ctx.restore();
      }

      // B. DRAW TELEMETRY RINGS
      ctx.save();
      ctx.translate(ring.current.x, ring.current.y);
      ctx.scale(scale.current, scale.current);
      ctx.rotate(rotation.current);

      // 1. Solid Inner Ring (square tube styling: 4 segments)
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.8;
      ctx.stroke();

      // 2. Dashed Slotted Outer Ring
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 1.5);
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 1.0;
      ctx.globalAlpha = 0.45;
      ctx.stroke();

      // 3. Small Center Dot
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = activeColor;
      ctx.fill();

      // 4. Crosshair Indicators
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(11, 0);
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = 1.0;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // C. DRAW SPARK PARTICLES
      for (let i = sparks.current.length - 1; i >= 0; i--) {
        const p = sparks.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05; // gravity
        p.vx *= 0.96; // drag
        p.vy *= 0.96;
        p.life -= 0.028;

        if (p.life <= 0) {
          sparks.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life * 0.9;
        ctx.shadowBlur = 6;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.restore();
      }

      // D. DRAW RIPPLES
      for (let i = ripples.current.length - 1; i >= 0; i--) {
        const rp = ripples.current[i];
        rp.radius += (rp.maxRadius - rp.radius) * 0.12;
        rp.life -= 0.04;
        if (rp.life <= 0) {
          ripples.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = rp.life;
        ctx.stroke();
        ctx.restore();
      }
    };

    tick();

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      cancelAnimationFrame(animId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 99999,
        pointerEvents: "none",
      }}
    />
  );
}

// ─── Runtime Scene Debugger ─────────────────────────────────────────────────
// Runs inside the R3F Canvas — reads true Three.js runtime state each frame.
// Logs visibility changes to console and renders an on-screen HUD overlay.

interface SceneSnapshot {
  name: string;
  visible: boolean;
  scale: string;
  note: string;
}

function SceneDebugger({ scrollRef }: { scrollRef: React.RefObject<number> }) {
  const { camera, gl, scene } = useThree();
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());
  const fpsRef = useRef(0);
  const [enabled, setEnabled] = useState(true);
  const [hudData, setHudData] = useState<{
    fps: number;
    progress: number;
    camPos: string;
    scenes: SceneSnapshot[];
    drawCalls: number;
    triangles: number;
    points: number;
    geometries: number;
    textures: number;
  }>({
    fps: 0,
    progress: 0,
    camPos: "",
    scenes: [],
    drawCalls: 0,
    triangles: 0,
    points: 0,
    geometries: 0,
    textures: 0,
  });

  // Log previous visibility so we only log CHANGES
  const prevVisibility = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === "D") setEnabled((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    console.log(
      "%c[SceneDebugger] Active. Press Shift+D to toggle overlay.',",
      "color:#7CA7FF;font-weight:bold"
    );
    console.log(
      "%c[SceneDebugger] Scene ranges: Semicolon(0-0.12) | City(0.12-0.25) | Neural(0.25-0.38) | Edu(0.38-0.5) | Jenga(0.5-0.65) | Projects(0.65-0.8) | Celestial(0.8-0.9) | Portal(0.9-1.0)",
      "color:#A67B5B"
    );
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useFrame((state, delta) => {
    if (!enabled) return;

    // FPS
    frameCount.current++;
    const now = performance.now();
    if (now - lastTime.current >= 500) {
      fpsRef.current = Math.round(frameCount.current * 1000 / (now - lastTime.current));
      frameCount.current = 0;
      lastTime.current = now;
    }

    const progress = scrollRef.current ?? 0;
    const cam = state.camera;
    const info = gl.info;

    // Collect scene group snapshots — look up by name set on each group's `name` prop
    const snapshots: SceneSnapshot[] = [];

    const SCENES = [
      { name: "GlobalAmbient", start: -1, end: 2 },   // always active
      { name: "Semicolon", start: 0, end: 0.22 },
      { name: "EnergeticStreams", start: 0, end: 0.12 },
      { name: "SoftwareCity", start: 0.12, end: 0.25 },
      { name: "NeuralNetwork", start: 0.25, end: 0.38 },
      { name: "EducationPathway", start: 0.38, end: 0.50 },
      { name: "KnowledgeReactor", start: 0.50, end: 0.65 },
      { name: "ProjectUniverses", start: 0.65, end: 0.80 },
      { name: "CelestialMerge", start: 0.80, end: 0.90 },
      { name: "ContactConsole", start: 0.90, end: 1.0 },
    ];

    SCENES.forEach(({ name, start, end }) => {
      const group = scene.getObjectByName(name) as THREE.Group | undefined;
      const isInRange = progress > start && progress <= end;
      const visible = group ? group.visible : false;
      const scaleVal = group ? group.scale.x.toFixed(3) : "N/A";
      const pos = group ? `z=${group.position.z.toFixed(1)}` : "";

      // Detect unexpected visibility change
      const prev = prevVisibility.current[name];
      if (prev !== undefined && prev !== visible) {
        const color = visible ? "color:lime" : "color:orange";
        console.log(
          `%c[SceneDebugger] ${name}: visible=${visible} | progress=${progress.toFixed(3)} | scale=${scaleVal} | inRange=${isInRange}`,
          color
        );
        if (!visible && isInRange) {
          console.error(
            `[SceneDebugger] ⚠️ ANOMALY: ${name} went INVISIBLE while scroll (${progress.toFixed(3)}) is inside its range (${start}-${end})`
          );
          // Log the full group state
          if (group) {
            console.error("[SceneDebugger] Group dump:", {
              visible: group.visible,
              scale: group.scale.toArray(),
              position: group.position.toArray(),
              parent: group.parent?.type,
              parentVisible: group.parent?.visible,
              children: group.children.length,
            });
          }
        }
      }
      prevVisibility.current[name] = visible;

      const note = !visible && isInRange ? "⚠️ HIDDEN IN RANGE" : isInRange ? "✓ ACTIVE" : "";
      snapshots.push({ name, visible, scale: scaleVal + " " + pos, note });
    });

    // Update HUD every 10 frames
    if (frameCount.current % 10 === 0) {
      setHudData({
        fps: fpsRef.current,
        progress: progress,
        camPos: `x:${cam.position.x.toFixed(1)} y:${cam.position.y.toFixed(1)} z:${cam.position.z.toFixed(1)}`,
        scenes: snapshots,
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        points: info.render.points,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
      });
    }
  });

  if (!enabled) return null;

  return (
    <Html
      style={{
        position: "fixed",
        top: 12,
        right: 12,
        background: "rgba(0,0,0,0.82)",
        color: "#7CA7FF",
        fontFamily: "monospace",
        fontSize: "11px",
        lineHeight: "1.5",
        padding: "10px 14px",
        borderRadius: "6px",
        border: "1px solid #7CA7FF44",
        pointerEvents: "none",
        zIndex: 999999,
        minWidth: "260px",
        backdropFilter: "blur(4px)",
      }}
      prepend
      zIndexRange={[999999, 999999]}
    >
      <div>
        <div style={{ color: "#fff", fontWeight: "bold", marginBottom: 6 }}>
          🔍 DEBUG [Shift+D to hide]
        </div>
        <div style={{ color: hudData.fps < 40 ? "#ff4444" : "#7CA7FF" }}>
          FPS: {hudData.fps}
        </div>
        <div>Progress: {(hudData.progress * 100).toFixed(1)}%</div>
        <div>Camera: {hudData.camPos}</div>
        <div>DrawCalls: {hudData.drawCalls} | Tris: {hudData.triangles}</div>
        <div>Points: {hudData.points} | Geo: {hudData.geometries} | Tex: {hudData.textures}</div>
        <hr style={{ border: "none", borderTop: "1px solid #7CA7FF44", margin: "6px 0" }} />
        {hudData.scenes.map((s) => (
          <div
            key={s.name}
            style={{
              color: s.note.includes("⚠️") ? "#ff4444" : s.note.includes("✓ ACTIVE") ? "#44ff88" : "#666",
              marginBottom: 2,
            }}
          >
            {s.note.includes("ACTIVE") ? "▶" : s.note.includes("⚠️") ? "⚠" : "·"} {s.name}:{" "}
            {s.visible ? "VISIBLE" : "hidden"} scale={s.scale}
            {s.note ? ` ${s.note}` : ""}
          </div>
        ))}
      </div>
    </Html>
  );
}

// ─── Main WebGL Canvas Stage Component ───────────────────────────────────────
export default function SemikolenEngine({
  theme,
  scrollRef,
  scrollProgress,
  socialBurst,
  onCourseSelect,
  physicsActive,
  setPhysicsActive,
}: SemikolenEngineProps) {
  const bgColors = PALETTES[theme];

  const mouseRef = useRef({ x: 0, y: 0 });
  const [shakeTrigger, setShakeTrigger] = useState<{ id: number; force: number } | null>(null);

  // Shared ref for block hover position and index to avoid React re-renders during high-frequency raycasting
  const hoveredBlockRef = useRef<{ index: number | null; pos: THREE.Vector3 | null }>({ index: null, pos: null });


  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleSocialClick = (platformName: string) => {
    const urls: Record<string, string> = {
      INSTAGRAM: "https://www.instagram.com/semikolen_/",
      LINKEDIN: "https://www.linkedin.com/company/semikolen-finishing-school/",
      X: "https://x.com/bairuhatech_",
    };
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.open(urls[platformName], "_blank");
      }
    }, 1200);
  };

  return (
    <>
      <div className={styles.backgroundCanvasContainer}>
        <Canvas
          shadows
          camera={{ position: [0, 0, 15], fov: 45, near: 0.5, far: 600 }}
          style={{ background: "transparent" }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          dpr={[1, 2]}
        >
          <fogExp2 attach="fog" args={[theme === "dark" ? "#06070B" : "#FAF8F5", 0.012]} />

          {/* Minimalist Studio & Spotlight lighting layout */}
          <ambientLight intensity={theme === "dark" ? 0.08 : 0.6} color={theme === "dark" ? "#100D0B" : "#FFF8F2"} />
          
          <directionalLight 
            castShadow 
            position={[8, 14, 8]} 
            intensity={theme === "dark" ? 0.4 : 1.5} 
            color={theme === "dark" ? "#FFA834" : "#FFFBF4"} 
          />
          
          <directionalLight 
            position={[-8, 6, -8]} 
            intensity={theme === "dark" ? 0.0 : 0.45} 
            color="#E2EAF8" 
          />

          <spotLight
            position={[0, 12, 0]}
            angle={0.45}
            penumbra={0.9}
            intensity={theme === "dark" ? 8.5 : 0.0}
            color="#FFAA55"
            castShadow
            shadow-bias={-0.0002}
          />

          {/* Semicolon Engine assemblies */}
          <SemicolonEngine scrollRef={scrollRef} theme={theme} />
          <EnergeticStreams scrollRef={scrollRef} theme={theme} />

          {/* Subtle Ambient Constellation Grid Background */}
          <GlobalAmbientBackground theme={theme} />

          {/* Scene 2: .io Software City */}
          <SoftwareCity scrollRef={scrollRef} theme={theme} />
          <Text
            position={[-1.2, 1.2, -6]}
            fontSize={0.34}
            color={theme === "dark" ? "#ffffff" : "#1e1b18"}
            font={MONO_FONT}
            anchorX="center"
            visible={scrollProgress > 0.12 && scrollProgress <= 0.25}
          >
            Where the future is coded.
          </Text>

          {/* Scene 3: .ai Neural Network */}
          <NeuralNetwork scrollRef={scrollRef} theme={theme} />

          {/* Scene 4: .org Robotics Labs */}
          <EducationPathway scrollRef={scrollRef} theme={theme} />

          {/* Scene 5: Courses Reactor (Jenga Tower Stack) */}
          <KnowledgeReactor
            scrollRef={scrollRef}
            theme={theme}
            onCourseSelect={onCourseSelect}
            onTriggerShake={(force) => setShakeTrigger({ id: Date.now(), force })}
            hoveredBlockRef={hoveredBlockRef}
            physicsActive={physicsActive}
            setPhysicsActive={setPhysicsActive}
          />

          {/* Scene 6: Floating Project Worlds */}
          <ProjectUniverses scrollRef={scrollRef} scrollProgress={scrollProgress} theme={theme} />

          {/* Scene 7: Celestial Merging */}
          <CelestialMerge scrollRef={scrollRef} theme={theme} />

          {/* Scene 8: Contact Portal & Social Gateways */}
          <ContactConsole
            scrollRef={scrollRef}
            theme={theme}
            onSocialRedirect={handleSocialClick}
          />

          {/* Evolving Morphing Particles */}
          <EvolvingParticles scrollRef={scrollRef} theme={theme} socialBurst={socialBurst} />

          {/* Camera coordinator mapping path */}
          <CameraPathController
            scrollRef={scrollRef}
            socialBurst={socialBurst}
            mouseRef={mouseRef}
            hoveredBlockRef={hoveredBlockRef}
            shakeTrigger={shakeTrigger}
          />

          {/* Runtime debug overlay — press Shift+D to toggle */}
          {DEBUG_OVERLAY && <SceneDebugger scrollRef={scrollRef} />}
        </Canvas>
      </div>

      <Interactive2DCursor theme={theme} />
    </>
  );
}

