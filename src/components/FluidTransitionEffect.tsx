"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer as ThreeEffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

// Shader Definition
const FluidShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uScrollProgress: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uMouseStrength: { value: 0 },
    uAberrationStrength: { value: 0.015 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uScrollProgress;
    uniform vec2 uMouse;
    uniform float uMouseStrength;
    uniform float uAberrationStrength;
    uniform vec2 uResolution;
    varying vec2 vUv;

    // Simplex 2D noise implementation for high performance
    vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
               -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0) )
      + i.x + vec3(0.0, i1.x, 1.0) );
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
        dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 a0 = x - floor(x + 0.5);
      vec3  m0 = m * ( 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h ) );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m0, g);
    }

    void main() {
      vec2 uv = vUv;

      // Aspect ratio correction for circular distance calculations
      float aspect = uResolution.x / uResolution.y;
      vec2 aspectCorrectedUv = vec2(uv.x * aspect, uv.y);
      vec2 mouseUv = uMouse * 0.5 + 0.5;
      vec2 aspectCorrectedMouse = vec2(mouseUv.x * aspect, mouseUv.y);

      // Wave Deformation (2D Simplex Noise domain warping)
      // Scale coordinates to control noise density/frequency
      vec2 noiseCoord = uv * 3.0;

      // Modulate noise velocity and scale with scroll progress and time
      float waveTime = uTime * (0.6 + uScrollProgress * 1.4);
      float baseAmp = 0.015 + uScrollProgress * 0.045;

      // Multi-layered noise loop (fBm-like)
      float n1 = snoise(noiseCoord + vec2(waveTime * 0.25, waveTime * 0.15));
      float n2 = snoise(noiseCoord * 1.8 - vec2(waveTime * 0.3, -waveTime * 0.2) + vec2(n1));
      float n3 = snoise(noiseCoord * 3.5 + vec2(n2, n1) * 1.2);

      vec2 distortionOffset = vec2(n2, n3) * baseAmp;

      // Mouse Coordinate Interaction (Glass-like refraction waves)
      vec2 mouseDir = aspectCorrectedUv - aspectCorrectedMouse;
      float mouseDistance = length(mouseDir);

      float effectRadius = 0.38;
      float mouseFalloff = smoothstep(effectRadius, 0.0, mouseDistance);
      
      // Localized circular refraction waves
      float ripple = sin(mouseDistance * 26.0 - uTime * 6.5) * mouseFalloff;
      vec2 mouseRefraction = normalize(mouseDir) * ripple * 0.075 * uMouseStrength;

      // Combine wave deformation noise offset with localized mouse refraction offset
      distortionOffset += mouseRefraction;

      // Chromatic Aberration sampling coordinates
      vec2 redUv = uv + distortionOffset * uAberrationStrength;
      vec2 greenUv = uv;
      vec2 blueUv = uv - distortionOffset * uAberrationStrength;

      // Clamp UV coordinates to avoid boundary edge wrap artifacts
      redUv = clamp(redUv, vec2(0.001), vec2(0.999));
      greenUv = clamp(greenUv, vec2(0.001), vec2(0.999));
      blueUv = clamp(blueUv, vec2(0.001), vec2(0.999));

      // Separate clean RGB channels
      float r = texture2D(tDiffuse, redUv).r;
      float g = texture2D(tDiffuse, greenUv).g;
      float b = texture2D(tDiffuse, blueUv).b;

      gl_FragColor = vec4(r, g, b, 1.0);
    }
  `,
};

// Context to share composer instance among children pass components
const ComposerContext = createContext<ThreeEffectComposer | null>(null);

interface EffectComposerProps {
  children: React.ReactNode;
}

export function EffectComposer({ children }: EffectComposerProps) {
  const { gl, scene, camera, size } = useThree();

  const composer = useMemo(() => {
    const comp = new ThreeEffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    comp.addPass(renderPass);
    return comp;
  }, [gl, scene, camera]);

  // Adjust composer size when viewport size updates
  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      composer.dispose();
    };
  }, [composer]);

  // We assign a renderPriority > 0 (e.g. 1) to block R3F default rendering
  useFrame((_, delta) => {
    // Empty priority hook to block default frame rendering
  }, 1);

  // Render composer content at priority 2, which runs after all updates
  useFrame((_, delta) => {
    composer.render(delta);
  }, 2);

  return (
    <ComposerContext.Provider value={composer}>
      {children}
    </ComposerContext.Provider>
  );
}

interface FluidTransitionEffectProps {
  mouse: React.MutableRefObject<THREE.Vector2>;
  scrollProgress: React.MutableRefObject<number>;
  theme: string;
}

export function FluidTransitionEffect({
  mouse,
  scrollProgress,
  theme,
}: FluidTransitionEffectProps) {
  const composer = useContext(ComposerContext);
  const { size } = useThree();

  const shaderPass = useMemo(() => {
    const pass = new ShaderPass(FluidShader);
    return pass;
  }, []);

  // Handle adding and removing the pass in the composer
  useEffect(() => {
    if (!composer) return;
    composer.addPass(shaderPass);
    return () => {
      composer.removePass(shaderPass);
      shaderPass.dispose();
    };
  }, [composer, shaderPass]);

  // Local state references to track mouse speed and handle compounding/dampening
  const lastMouse = useRef(new THREE.Vector2(0, 0));
  const mouseStrength = useRef(0);

  useFrame((state) => {
    if (!shaderPass) return;

    // Track mouse coordinate velocity
    const currentMouse = mouse.current;
    const dist = currentMouse.distanceTo(lastMouse.current);

    // Compound force upon movement
    if (dist > 0.00005) {
      mouseStrength.current += dist * 0.55;
    }

    // Dampen mouse interaction strength with a decay factor of 0.05 per frame
    mouseStrength.current = THREE.MathUtils.lerp(mouseStrength.current, 0, 0.05);
    lastMouse.current.copy(currentMouse);

    // Update uniforms
    const uniforms = shaderPass.uniforms;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uScrollProgress.value = scrollProgress.current;
    uniforms.uMouse.value.copy(currentMouse);
    uniforms.uMouseStrength.value = THREE.MathUtils.clamp(mouseStrength.current, 0, 1.2);

    // Dynamically adjust chromatic aberration strength based on movement and scrolling speeds
    // Stronger glitch fringing during rapid scrolling or mouse sweeping
    const motionAberration = mouseStrength.current * 0.07;
    const scrollAberration = scrollProgress.current * 0.018;
    uniforms.uAberrationStrength.value = 0.0015 + motionAberration + scrollAberration;

    uniforms.uResolution.value.set(size.width, size.height);
  });

  return null;
}
