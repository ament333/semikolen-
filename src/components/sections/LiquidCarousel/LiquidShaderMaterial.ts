import * as THREE from "three";
import { shaderMaterial } from "@react-three/drei";

export const LiquidShaderMaterial = shaderMaterial(
  {
    uTime: 0,
    uVelocity: 0,
    tDiffuse: new THREE.Texture(),
  },
  // Vertex Shader
  // Standard UV passing, plus a slight structural Z-bend based on horizontal UV to make it look like a curved glass plate
  `
    varying vec2 vUv;
    uniform float uVelocity;
    
    void main() {
      vUv = uv;
      vec3 pos = position;
      
      // Slight bend along the X-axis for a curved display feel when moving fast
      // This is a subtle physical deformation
      float bend = sin(uv.x * 3.14159265359) * uVelocity * 0.2;
      pos.z += bend;
      
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  // Fragment Shader
  `
    uniform float uTime;
    uniform float uVelocity;
    uniform sampler2D tDiffuse;
    varying vec2 vUv;

    // Simplex 2D noise
    vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
    float snoise(vec2 v){
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
               -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
      + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
        dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    void main() {
      // 1. Calculate base liquid displacement
      // Combining sine wave mapped to Y axis and simplex noise mapping to X/Y
      float wave = sin(vUv.y * 10.0 + uTime * 2.0) * 0.5;
      float noise = snoise(vec2(vUv.x * 5.0 + uTime, vUv.y * 5.0 - uTime));
      
      // Distortion strength scales directly with velocity. No velocity = 0 distortion.
      // Abs velocity to ensure distortion scales regardless of drag direction
      float vMag = abs(uVelocity); 
      
      // The offset vector for the UV coordinates
      // The liquid effect feels organic because it mixes mathematical wave and cloud noise
      vec2 offset = vec2(
        noise * 0.1 * vMag,
        (wave + noise * 0.5) * 0.1 * vMag
      );
      
      vec2 displacedUv = vUv + offset;

      // 2. Chromatic Aberration (RGB Shift)
      // The shift spreads outwards based on velocity.
      // We calculate a red, green, and blue UV sample slightly offset horizontally
      
      // If velocity is 0, the shift is 0, keeping the image crisp
      float rShift = 0.02 * uVelocity; 
      float bShift = -0.02 * uVelocity;
      
      // Sample the texture 3 times at the displaced coordinates + chromatic shifts
      float r = texture2D(tDiffuse, displacedUv + vec2(rShift, 0.0)).r;
      float g = texture2D(tDiffuse, displacedUv).g; // Green stays anchored in the center
      float b = texture2D(tDiffuse, displacedUv + vec2(bShift, 0.0)).b;
      
      // Recombine channels
      gl_FragColor = vec4(r, g, b, 1.0);
      
      // OPTIONAL: Add a slight darkening vignette or reflection edge based on distortion? 
      // We keep it clean per the prompt.
    }
  `
);
