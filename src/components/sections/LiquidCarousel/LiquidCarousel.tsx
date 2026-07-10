"use client";

import React, { useRef, useState, useMemo } from "react";
import * as THREE from "three";
import { Canvas, useFrame, extend } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useDrag, useWheel } from "@use-gesture/react";
import { showcaseImages, type ShowcaseImage } from "@/data/showcaseImages";
import styles from "./LiquidCarousel.module.css";
import { LiquidShaderMaterial } from "./LiquidShaderMaterial";

// Register the custom shader material so R3F can use it as <liquidShaderMaterial />
extend({ LiquidShaderMaterial });

// Add TypeScript definitions for the custom material
declare module "@react-three/fiber" {
  interface ThreeElements {
    liquidShaderMaterial: any;
  }
}

// ------------------------------------------------------------------
// CarouselItem: A single image plane in the cylinder
// ------------------------------------------------------------------
function CarouselItem({
  image,
  index,
  total,
  radius,
  carouselRotationRef,
  velocityRef,
}: {
  image: ShowcaseImage;
  index: number;
  total: number;
  radius: number;
  carouselRotationRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<any>(null);
  
  // Load texture with standard minification filtering optimizations
  const baseTexture = useTexture(image.imageUrl);
  const texture = useMemo(() => {
    const tex = baseTexture.clone();
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }, [baseTexture]);

  // Calculate cylindrical position
  const angle = (index / total) * Math.PI * 2;

  useFrame((state) => {
    if (!meshRef.current || !materialRef.current) return;

    // 1. Calculate world position based on the carousel's overall rotation
    // This creates the unified cylinder layout
    const currentAngle = angle + carouselRotationRef.current;
    
    const x = Math.sin(currentAngle) * radius;
    const z = Math.cos(currentAngle) * radius;
    
    meshRef.current.position.set(x, 0, z);
    
    // Billboard effect: Always face perfectly outward from the center
    meshRef.current.rotation.y = currentAngle;

    // 2. Pass time and velocity into the GLSL shader
    materialRef.current.uTime = state.clock.getElapsedTime();
    // Smooth the velocity value being sent to the shader so the chromatic aberration/warp doesn't stutter
    materialRef.current.uVelocity = THREE.MathUtils.lerp(
      materialRef.current.uVelocity,
      velocityRef.current,
      0.1
    );
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[4, 2.5, 32, 32]} />
      <liquidShaderMaterial
        ref={materialRef}
        tDiffuse={texture}
        transparent={true}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ------------------------------------------------------------------
// Scene Manager: Handles physics, inertia, and lerping
// ------------------------------------------------------------------
function SceneManager({ images }: { images: ShowcaseImage[] }) {
  // Artificial Physics State
  // velocity tracks raw dragging speed. targetRotation accumulates velocity. currentRotation lerps to target.
  const velocityRef = useRef(0);
  const targetRotationRef = useRef(0);
  const currentRotationRef = useRef(0);
  
  const radius = 8; // Size of the cylinder

  // Bind interactions via @use-gesture/react
  // We attach this to the a full-screen invisible plane so dragging works anywhere
  const bind = useDrag(({ delta: [dx] }) => {
    // When dragging, dx is the pixel delta, we convert it to a rotational angle
    const rotationDelta = dx * 0.005;
    targetRotationRef.current += rotationDelta;
    
    // Map drag delta to our artificial physics velocity
    // A faster whip generates a larger delta per frame
    velocityRef.current = dx * 0.05;
  });

  const bindWheel = useWheel(({ delta: [, dy] }) => {
    // For trackpads and scroll wheels
    const rotationDelta = dy * -0.002;
    targetRotationRef.current += rotationDelta;
    velocityRef.current = dy * -0.01;
  });

  useFrame(() => {
    // 1. Friction Decay (Heavy Mechanical Glide)
    // On every frame, velocity multiplies by 0.95. This means if you let go, 
    // it continues spinning but slowly grinds to a halt.
    velocityRef.current *= 0.95;
    
    // If velocity is effectively 0, snap it to 0 to prevent micro-calculations
    if (Math.abs(velocityRef.current) < 0.001) {
      velocityRef.current = 0;
    } else {
      // Continue adding residual velocity to the target rotation to create the glide
      targetRotationRef.current += velocityRef.current;
    }

    // 2. The Lerp (Rubber-banding)
    // Interpolate current rotation towards target rotation by 5% every frame
    currentRotationRef.current = THREE.MathUtils.lerp(
      currentRotationRef.current,
      targetRotationRef.current,
      0.05
    );
  });

  return (
    <group {...(bind() as any)} {...(bindWheel() as any)}>
      {/* Invisible interaction plane covering the screen to catch drag events */}
      <mesh visible={false} position={[0, 0, 0]}>
        <planeGeometry args={[100, 100]} />
        <meshBasicMaterial />
      </mesh>

      {/* Render the image planes */}
      {images.map((img, i) => (
        <CarouselItem
          key={img.id}
          image={img}
          index={i}
          total={images.length}
          radius={radius}
          carouselRotationRef={currentRotationRef}
          velocityRef={velocityRef}
        />
      ))}
    </group>
  );
}

// ------------------------------------------------------------------
// Main Component
// ------------------------------------------------------------------
export default function LiquidCarousel() {
  // Use exactly the 11 images
  const images = [...showcaseImages].sort((a, b) => a.displayOrder - b.displayOrder).slice(0, 11);

  return (
    <section className={styles.carouselSection} style={{ width: "100vw", height: "100vh", background: "#050505", overflow: "hidden" }}>
      <Canvas
        camera={{ position: [0, 0, 12], fov: 45 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        style={{ touchAction: "none" }} // Critical for @use-gesture on mobile
      >
        <SceneManager images={images} />
      </Canvas>
    </section>
  );
}
