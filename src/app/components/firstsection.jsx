import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const MOUNTAIN_DATA_URI = "/image/download.webp";

const CLOUD_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CLOUD_FRAGMENT = `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOpacity;
  uniform vec3 uColorTop;
  uniform vec3 uColorBottom;
  varying vec2 vUv;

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

  void main() {
    vec2 uv = vUv * vec2(2.0, 1.0);
    uv.x += uTime * uSpeed;
    float n = fbm(uv) * 0.5 + 0.5;
    float mask = smoothstep(0.2, 0.9, n)
                 * smoothstep(0.0, 0.3, vUv.y)
                 * (1.0 - vUv.y * 0.6);
    vec3 color = mix(uColorBottom, uColorTop, vUv.y);
    gl_FragColor = vec4(color, mask * uOpacity);
  }
`;

const TITLE_WORDS = ["INNOVATIVE", "COLLABORATIVE", "SEMIKOLEN"];
const HIGHLIGHT_WORD = "SEMIKOLEN";
const BG_COLOR = "#eceae6";

export default function MountainReliefDemo() {
  const mountRef = useRef(null);
  const stateRef = useRef({});
  const [depthOn, setDepthOn] = useState(true);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG_COLOR);
    scene.fog = new THREE.Fog(new THREE.Color(BG_COLOR), 4, 15);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8a88, 1.1);
    scene.add(hemi);
    const rakeLight = new THREE.DirectionalLight(0xfff4e8, 0.9);
    rakeLight.position.set(-4, 2.2, 3);
    scene.add(rakeLight);
    const fillLight = new THREE.DirectionalLight(0xdce6ee, 0.35);
    fillLight.position.set(3, 1, -2);
    scene.add(fillLight);

    const group = new THREE.Group();
    group.rotation.x = THREE.MathUtils.degToRad(-16);
    scene.add(group);

    const loader = new THREE.TextureLoader();
    const texture = loader.load(MOUNTAIN_DATA_URI, () => setReady(true));
    texture.colorSpace = THREE.SRGBColorSpace;

    const geometry = new THREE.PlaneGeometry(9, 6, 140, 90);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      displacementMap: texture,
      displacementScale: 0,
      displacementBias: 0,
      roughness: 1,
      metalness: 0,
    });
    const mountainMesh = new THREE.Mesh(geometry, material);
    group.add(mountainMesh);

    function makeCloudLayer({ z, scale, opacity, speed, top, bottom, driftAmp, driftSpeed, baseX }) {
      const uniforms = {
        uTime: { value: Math.random() * 10 },
        uSpeed: { value: speed },
        uOpacity: { value: opacity },
        uColorTop: { value: new THREE.Color(top) },
        uColorBottom: { value: new THREE.Color(bottom) },
      };
      const mat = new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        uniforms,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 6, 1, 1), mat);
      mesh.position.set(baseX, -0.6, z);
      mesh.scale.setScalar(scale);
      scene.add(mesh);
      return { mesh, uniforms, driftAmp, driftSpeed, baseX, phase: Math.random() * Math.PI * 2 };
    }

    const clouds = [
      makeCloudLayer({ z: -3.2, scale: 2.5, opacity: 0.6, speed: 0.05, top: "#ffffff", bottom: "#d7d7d4", driftAmp: 0.9, driftSpeed: 0.05, baseX: -0.5 }),
      makeCloudLayer({ z: -1.6, scale: 1.7, opacity: 0.48, speed: 0.08, top: "#ffffff", bottom: "#cfcfcb", driftAmp: 1.3, driftSpeed: 0.08, baseX: 0.4 }),
      makeCloudLayer({ z: 1.2, scale: 1.35, opacity: 0.32, speed: 0.11, top: "#ffffff", bottom: "#e3e3e0", driftAmp: 1.6, driftSpeed: 0.11, baseX: -0.3 }),
    ];

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    function handlePointerMove(e) {
      const rect = mount.getBoundingClientRect();
      pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.targetY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }
    mount.addEventListener("pointermove", handlePointerMove);

    let frameId;
    let depthCurrent = 0;
    const clock = new THREE.Clock();

    function animate() {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      clouds.forEach(({ mesh, uniforms, driftAmp, driftSpeed, baseX, phase }) => {
        uniforms.uTime.value += delta;
        mesh.position.x = baseX + Math.sin(elapsed * driftSpeed + phase) * driftAmp;
      });

      const depthTarget = stateRef.current.depthOn ? 1 : 0;
      depthCurrent += (depthTarget - depthCurrent) * 0.06;
      material.displacementScale = -1.5 * depthCurrent;
      material.displacementBias = 0.72 * depthCurrent;

      if (!reducedMotion) {
        pointer.x += (pointer.targetX - pointer.x) * 0.05;
        pointer.y += (pointer.targetY - pointer.y) * 0.05;
        camera.position.x = pointer.x * 0.5;
        camera.position.y = 0.3 - pointer.y * 0.25;
        group.rotation.z = Math.sin(elapsed * 0.15) * 0.01;
      }
      camera.lookAt(0, -0.2, 0);

      renderer.render(scene, camera);
    }
    animate();

    function handleResize() {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      mount.removeEventListener("pointermove", handlePointerMove);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      clouds.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  useEffect(() => {
    stateRef.current.depthOn = depthOn;
  }, [depthOn]);

  return (
    <div style={styles.wrap}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500&display=swap');
        .srd-word {
          display: inline-block;
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.9s cubic-bezier(0.16,1,0.3,1), transform 0.9s cubic-bezier(0.16,1,0.3,1);
        }
        .srd-word.srd-in {
          opacity: 1;
          transform: translateY(0);
        }
      `}</style>

      <div ref={mountRef} style={styles.canvasWrap} />

      <div style={styles.overlay}>
        <h1 style={styles.title}>
          {TITLE_WORDS.map((word, i) => (
            <span
              key={word}
              className={`srd-word ${ready ? "srd-in" : ""}`}
              style={{
                transitionDelay: `${0.25 + i * 0.15}s`,
                color: word === HIGHLIGHT_WORD ? "#4a6b7a" : "#1c1c1a",
                marginRight: "0.35em",
              }}
            >
              {word}
            </span>
          ))}
        </h1>
      </div>

      <div style={styles.controls}>
        <button
          style={{ ...styles.toggleBtn, ...(depthOn ? styles.toggleBtnActive : {}) }}
          onClick={() => setDepthOn((v) => !v)}
        >
          <span style={styles.dot(depthOn)} />
          {depthOn ? "3D relief on" : "Flat photo"}
        </button>
        <span style={styles.hint}>Move your mouse to look around</span>
      </div>

      {!ready && <div style={styles.loading}>Loading terrain…</div>}
    </div>
  );
}

const styles = {
  wrap: {
    position: "relative",
    width: "100%",
    height: "100%",
    minHeight: 520,
    background: BG_COLOR,
    overflow: "hidden",
    fontFamily: "'Inter', sans-serif",
  },
  canvasWrap: {
    position: "absolute",
    inset: 0,
  },
  overlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
    padding: "0 1.5rem",
  },
  title: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 600,
    letterSpacing: "-0.01em",
    fontSize: "clamp(2.4rem, 7.5vw, 6.2rem)",
    textAlign: "center",
    margin: 0,
    textTransform: "uppercase",
    lineHeight: 1.15,
  },
  controls: {
    position: "absolute",
    left: "1.25rem",
    bottom: "1.25rem",
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    zIndex: 2,
  },
  toggleBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.5rem",
    padding: "0.55rem 1rem",
    borderRadius: "999px",
    border: "1px solid rgba(28,28,26,0.18)",
    background: "rgba(255,255,255,0.7)",
    backdropFilter: "blur(6px)",
    fontFamily: "'Inter', sans-serif",
    fontSize: "0.8rem",
    fontWeight: 500,
    color: "#1c1c1a",
    cursor: "pointer",
  },
  toggleBtnActive: {
    background: "rgba(74,107,122,0.12)",
    borderColor: "rgba(74,107,122,0.4)",
  },
  dot: (on) => ({
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: on ? "#4a6b7a" : "#9a9a96",
    display: "inline-block",
  }),
  hint: {
    fontSize: "0.72rem",
    color: "#6b6b66",
    fontFamily: "'Inter', sans-serif",
  },
  loading: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.85rem",
    color: "#6b6b66",
    fontFamily: "'Inter', sans-serif",
    zIndex: 3,
  },
};