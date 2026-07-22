"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, SelectiveBloom } from "@react-three/postprocessing";
import * as THREE from "three";

const MOUNTAIN_URL = "/image/download.webp";

type MouseState = { x: number; y: number; targetX: number; targetY: number };
type ThemeMode = "light" | "dark";

interface SceneProps {
  mouseRef: React.RefObject<MouseState>;
  scrollProgressRef: React.RefObject<number>;
  themeRef: React.RefObject<ThemeMode>;
}

const PALETTE: Record<ThemeMode, { sky: string; skyLow: string; fog: string; peak: string }> = {
  dark: { sky: "#06070b", skyLow: "#12141c", fog: "#0d0f16", peak: "#e7ecf5" },
  light: { sky: "#faf8f5", skyLow: "#eee7db", fog: "#f2ece2", peak: "#fffdf9" },
};

// ---------------------------------------------------------------------------
// Shared noise / cloud shader
// ---------------------------------------------------------------------------

const NOISE_GLSL = `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}

  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187,0.366025403784439,
                         -0.577350269189626,0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0,0.0) : vec2(0.0,1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
             + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
                dot(x12.zw,x12.zw)), 0.0);
    m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 uv) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * snoise(uv);
      uv *= 2.0;
      amp *= 0.5;
    }
    return value;
  }
`;

const CLOUD_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Soft drifting cloud/fog mass. `uVerticalBias` > 0.5 favours the top of the
// plane (sky clouds), < 0.5 favours the bottom (ground fog).
const CLOUD_FRAGMENT = `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOpacity;
  uniform vec3 uColorTop;
  uniform vec3 uColorBottom;
  uniform float uVerticalBias;
  uniform float uScale;
  varying vec2 vUv;

  ${NOISE_GLSL}

  void main() {
    vec2 uv = vUv * vec2(2.2, 1.1) * uScale;
    uv.x += uTime * uSpeed;
    float n = fbm(uv) * 0.5 + 0.5;
    float band = uVerticalBias > 0.5
      ? smoothstep(0.0, 0.35, vUv.y) * (1.0 - vUv.y * 0.5)
      : smoothstep(1.0, 0.55, vUv.y);
    float mask = smoothstep(0.2, 0.85, n) * band;
    vec3 color = mix(uColorBottom, uColorTop, vUv.y);
    gl_FragColor = vec4(color, mask * uOpacity);
  }
`;

interface CloudUniforms {
  uTime: { value: number };
  uSpeed: { value: number };
  uOpacity: { value: number };
  uColorTop: { value: THREE.Color };
  uColorBottom: { value: THREE.Color };
  uVerticalBias: { value: number };
  uScale: { value: number };
  [key: string]: { value: unknown };
}

function makeCloudMaterial(opts: {
  top: string;
  bottom: string;
  opacity: number;
  speed: number;
  verticalBias: number;
  scale: number;
}) {
  const uniforms: CloudUniforms = {
    uTime: { value: Math.random() * 20 },
    uSpeed: { value: opts.speed },
    uOpacity: { value: opts.opacity },
    uColorTop: { value: new THREE.Color(opts.top) },
    uColorBottom: { value: new THREE.Color(opts.bottom) },
    uVerticalBias: { value: opts.verticalBias },
    uScale: { value: opts.scale },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERTEX,
    fragmentShader: CLOUD_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  return { material, uniforms };
}

// ---------------------------------------------------------------------------
// Mountain cutout texture: bakes the near-white fog background of the source
// photo into real alpha so the layer composites over the sky/back-mountain
// layers instead of showing a hard rectangle.
// ---------------------------------------------------------------------------

function smoothstepJS(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function useCutoutMountainTexture(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
        const alpha = 1 - smoothstepJS(0.72, 0.94, lum);
        data[i + 3] = Math.round(alpha * 255);
      }
      ctx.putImageData(imageData, 0, 0);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      setTexture(tex);
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);

  return texture;
}

// ---------------------------------------------------------------------------
// Camera rig shared by both canvases: identical math applied independently in
// each so the two overlaid canvases stay in visual lockstep.
// ---------------------------------------------------------------------------

function CameraRig({
  mouseRef,
  scrollProgressRef,
  baseZ,
  dolly,
}: {
  mouseRef: React.RefObject<MouseState>;
  scrollProgressRef: React.RefObject<number>;
  baseZ: number;
  dolly: number;
}) {
  const { camera } = useThree();

  useFrame(() => {
    const mouse = mouseRef.current;
    if (!mouse) return;
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    const scroll = scrollProgressRef.current ?? 0;

    camera.position.x = mouse.x * 0.45;
    camera.position.y = 0.25 - mouse.y * 0.22;
    camera.position.z = baseZ - scroll * dolly;
    camera.lookAt(mouse.x * 0.2, 0, -2);
  });

  return null;
}

// ---------------------------------------------------------------------------
// Layers
// ---------------------------------------------------------------------------

function SkyBackdrop({ themeRef }: { themeRef: React.RefObject<ThemeMode> }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorTop: { value: new THREE.Color(PALETTE.dark.sky) },
      uColorBottom: { value: new THREE.Color(PALETTE.dark.skyLow) },
    }),
    []
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
    const theme = themeRef.current ?? "dark";
    const palette = PALETTE[theme];
    const breathe = Math.sin(uniforms.uTime.value * 0.05) * 0.5 + 0.5;
    uniforms.uColorTop.value.set(palette.sky).lerp(new THREE.Color(palette.skyLow), breathe * 0.08);
    uniforms.uColorBottom.value.set(palette.skyLow);
  });

  return (
    <mesh position={[0, 1, -7]} scale={[36, 22, 1]} renderOrder={-10}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={matRef}
        transparent={false}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={CLOUD_VERTEX}
        fragmentShader={`
          uniform vec3 uColorTop;
          uniform vec3 uColorBottom;
          varying vec2 vUv;
          void main() {
            vec3 color = mix(uColorBottom, uColorTop, pow(vUv.y, 0.8));
            gl_FragColor = vec4(color, 1.0);
          }
        `}
      />
    </mesh>
  );
}

function BackMountains({ texture, themeRef }: { texture: THREE.Texture; themeRef: React.RefObject<ThemeMode> }) {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;
    const theme = themeRef.current ?? "dark";
    mat.color.set(PALETTE[theme].skyLow).lerp(new THREE.Color("#ffffff"), 0.15);
  });

  return (
    <mesh position={[0.6, 0.4, -2.6]} scale={[9.5, 6.2, 1]} renderOrder={-5}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial
        ref={materialRef}
        map={texture}
        transparent
        depthWrite={false}
        roughness={1}
        metalness={0}
        opacity={0.55}
        fog={false}
      />
    </mesh>
  );
}

function MainMountain({
  texture,
  themeRef,
  meshRef,
}: {
  texture: THREE.Texture;
  themeRef: React.RefObject<ThemeMode>;
  meshRef: React.RefObject<THREE.Mesh | null>;
}) {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, 48, 48), []);

  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;
    const theme = themeRef.current ?? "dark";
    mat.color.set(theme === "dark" ? "#c9cfda" : "#ffffff");
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, -0.3, 0]} scale={[12, 8, 1]} renderOrder={0}>
      <meshStandardMaterial
        ref={materialRef}
        map={texture}
        displacementMap={texture}
        displacementScale={0.06}
        transparent
        depthWrite={false}
        roughness={1}
        metalness={0}
      />
    </mesh>
  );
}

function FrontRocks({ themeRef }: { themeRef: React.RefObject<ThemeMode> }) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#05050a") },
      uFogColor: { value: new THREE.Color(PALETTE.dark.fog) },
    }),
    []
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta * 0.02;
    const theme = themeRef.current ?? "dark";
    uniforms.uColor.value.set(theme === "dark" ? "#05050a" : "#3a342c");
    uniforms.uFogColor.value.set(PALETTE[theme].fog);
  });

  return (
    <mesh position={[0, -1.85, 1.4]} scale={[16, 3.4, 1]} renderOrder={5}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={CLOUD_VERTEX}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uColor;
          uniform vec3 uFogColor;
          varying vec2 vUv;
          ${NOISE_GLSL}
          void main() {
            float ridge = fbm(vec2(vUv.x * 3.0 + uTime, 0.5)) * 0.5 + 0.5;
            float edge = 0.32 + ridge * 0.4;
            float silhouette = smoothstep(edge - 0.04, edge + 0.04, 1.0 - vUv.y);
            float fogFade = smoothstep(edge + 0.18, edge - 0.05, 1.0 - vUv.y);
            vec3 color = mix(uColor, uFogColor, fogFade * 0.6);
            gl_FragColor = vec4(color, silhouette);
          }
        `}
      />
    </mesh>
  );
}

const CLOUD_PALETTE: Record<ThemeMode, { top: [string, string]; bottom: [string, string] }> = {
  light: { top: ["#ffffff", "#ffffff"], bottom: ["#c7cdd8", "#c2c8d4"] },
  dark: { top: ["#2b2f3c", "#272b38"], bottom: ["#14151b", "#121319"] },
};

function BackClouds({ themeRef }: { themeRef: React.RefObject<ThemeMode> }) {
  const layers = useMemo(
    () => [
      makeCloudMaterial({ top: "#ffffff", bottom: "#c7cdd8", opacity: 0.4, speed: 0.012, verticalBias: 1, scale: 0.8 }),
      makeCloudMaterial({ top: "#ffffff", bottom: "#c2c8d4", opacity: 0.32, speed: -0.017, verticalBias: 1, scale: 1.1 }),
    ],
    []
  );

  useFrame((_, delta) => {
    const theme = themeRef.current ?? "dark";
    const palette = CLOUD_PALETTE[theme];
    layers.forEach(({ uniforms }, i) => {
      uniforms.uTime.value += delta;
      uniforms.uColorTop.value.set(palette.top[i]);
      uniforms.uColorBottom.value.set(palette.bottom[i]);
    });
  });

  return (
    <>
      <mesh position={[-0.6, 0.9, -1.4]} scale={[13, 5, 1]} renderOrder={-3}>
        <planeGeometry args={[1, 1]} />
        <primitive object={layers[0].material} attach="material" />
      </mesh>
      <mesh position={[0.8, 0.5, -0.7]} scale={[14, 4.5, 1]} renderOrder={-2}>
        <planeGeometry args={[1, 1]} />
        <primitive object={layers[1].material} attach="material" />
      </mesh>
    </>
  );
}

const GROUND_FOG_PALETTE: Record<ThemeMode, { top: string; bottom: string }> = {
  light: { top: "#e8e8ea", bottom: "#f4f4f2" },
  dark: { top: "#1c1e26", bottom: "#23262f" },
};

function GroundFog({
  scrollProgressRef,
  themeRef,
}: {
  scrollProgressRef: React.RefObject<number>;
  themeRef: React.RefObject<ThemeMode>;
}) {
  const { material, uniforms } = useMemo(
    () => makeCloudMaterial({ top: "#e8e8ea", bottom: "#f4f4f2", opacity: 0.5, speed: 0.02, verticalBias: 0, scale: 1.4 }),
    []
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
    const scroll = scrollProgressRef.current ?? 0;
    uniforms.uOpacity.value = 0.5 + scroll * 0.4;
    const theme = themeRef.current ?? "dark";
    const palette = GROUND_FOG_PALETTE[theme];
    uniforms.uColorTop.value.set(palette.top);
    uniforms.uColorBottom.value.set(palette.bottom);
  });

  return (
    <mesh position={[0, -0.9, 0.6]} scale={[15, 3.2, 1]} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function Lighting({
  hemiRef,
  sunRef,
  fillRef,
}: {
  hemiRef: React.RefObject<THREE.HemisphereLight | null>;
  sunRef: React.RefObject<THREE.DirectionalLight | null>;
  fillRef: React.RefObject<THREE.DirectionalLight | null>;
}) {
  useFrame(({ clock }) => {
    const light = sunRef.current;
    if (!light) return;
    const t = clock.getElapsedTime();
    light.position.set(-4 + Math.sin(t * 0.06) * 2.5, 2.2 + Math.cos(t * 0.05) * 0.6, 3);
    light.intensity = 0.75 + (Math.sin(t * 0.17) * 0.5 + 0.5) * 0.35;
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={["#ffffff", "#8a8a88", 0.9]} />
      <directionalLight ref={sunRef} color="#fff4e8" position={[-4, 2.2, 3]} intensity={0.9} />
      <directionalLight ref={fillRef} color="#dce6ee" position={[3, 1, -2]} intensity={0.3} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Back canvas: sky, back mountains, main mountain, back clouds, ground fog,
// front rocks, lighting + bloom. Everything the title sits *in front of*.
// ---------------------------------------------------------------------------

export function HeroBackScene(props: SceneProps) {
  const texture = useCutoutMountainTexture(MOUNTAIN_URL);
  const mountainMeshRef = useRef<THREE.Mesh>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);

  const [readyForBloom, setReadyForBloom] = useState(false);

  useEffect(() => {
    if (texture && mountainMeshRef.current && hemiRef.current && sunRef.current && fillRef.current) {
      setReadyForBloom(true);
    }
  }, [texture]);

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false }}
      camera={{ fov: 45, near: 0.1, far: 100, position: [0, 0.25, 6.2] }}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <CameraRig mouseRef={props.mouseRef} scrollProgressRef={props.scrollProgressRef} baseZ={6.2} dolly={2.4} />
      <Lighting hemiRef={hemiRef} sunRef={sunRef} fillRef={fillRef} />
      <SkyBackdrop themeRef={props.themeRef} />
      <BackClouds themeRef={props.themeRef} />
      <BackMountains texture={texture ?? PLACEHOLDER_TEXTURE} themeRef={props.themeRef} />
      {texture && <MainMountain texture={texture} themeRef={props.themeRef} meshRef={mountainMeshRef} />}
      <GroundFog scrollProgressRef={props.scrollProgressRef} themeRef={props.themeRef} />
      <FrontRocks themeRef={props.themeRef} />
      {/* Restricted to the mountain mesh only: a scene-wide Bloom washes the
          whole frame gray once clouds/snow cover enough of the screen to
          exceed the luminance threshold. */}
      {readyForBloom && (
        <EffectComposer multisampling={0}>
          <SelectiveBloom
            selection={[mountainMeshRef as React.RefObject<THREE.Object3D>]}
            lights={[hemiRef, sunRef, fillRef] as React.RefObject<THREE.Object3D>[]}
            luminanceThreshold={0.7}
            luminanceSmoothing={0.3}
            intensity={0.7}
            mipmapBlur
            radius={0.35}
          />
        </EffectComposer>
      )}
    </Canvas>
  );
}

// A 1x1 transparent placeholder so BackMountains never renders with a `null`
// texture while the cutout canvas is still processing the source image.
const PLACEHOLDER_TEXTURE = new THREE.Texture();

// ---------------------------------------------------------------------------
// Front canvas: the cloud layer that drifts in front of the DOM title.
// ---------------------------------------------------------------------------

function FrontCloudLayer() {
  const { material, uniforms } = useMemo(
    () => makeCloudMaterial({ top: "#ffffff", bottom: "#ffffff", opacity: 0.62, speed: 0.02, verticalBias: 1, scale: 0.4 }),
    []
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
  });

  return (
    <mesh position={[0, 0.1, 3]} scale={[15, 7, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

export function HeroFrontScene(props: SceneProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 45, near: 0.1, far: 100, position: [0, 0.25, 6.2] }}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <CameraRig mouseRef={props.mouseRef} scrollProgressRef={props.scrollProgressRef} baseZ={6.2} dolly={2.4} />
      <FrontCloudLayer />
    </Canvas>
  );
}
