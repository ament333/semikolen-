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

    const meshesToWireframe: THREE.Mesh[] = [];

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
          // Premium Dark base with Iridescent "Variety Colors" shining
          (mesh as any).material = new THREE.MeshPhysicalMaterial({
            color: 0x151515, // Dark black base
            emissive: 0x000000, // Removed gold
            metalness: 1.0,
            roughness: 0.2,
            iridescence: 1.0, // This creates the "variety colors" rainbow shine!
            iridescenceIOR: 1.5,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            side: THREE.DoubleSide
          });
        }

        // Collect mesh to add wireframe later (avoid infinite traverse loop)
        meshesToWireframe.push(mesh);
      }

      if ((child as THREE.Bone).isBone) {
        const name = child.name.toLowerCase();
        if (name.includes("spine") || name.includes("neck") || name.includes("cervical") || name.includes("thoracic")) {
          bones.push(child as THREE.Bone);
        }
      }
    });

    // --- HUMAN / ELECTRONIC TECH FUSION ---
    // Apply wireframes after traversal to avoid Maximum Call Stack Exceeded
    meshesToWireframe.forEach((mesh) => {
      const wireframeMesh = new THREE.Mesh(
        mesh.geometry,
        new THREE.MeshNormalMaterial({
          wireframe: true,
          transparent: true,
          opacity: 0.6
        })
      );
      // Scale it just slightly larger than the bone so it wraps it tightly
      wireframeMesh.scale.set(1.02, 1.02, 1.02);
      mesh.add(wireframeMesh);
    });

    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0) {
      // Zoomed the spine significantly more
      const baseScale = 11.5 / maxDim; 
      // Increased X and Z scales to increase "width/thickness", kept Y at 1.4 for length
      scene.scale.set(baseScale * 1.5, baseScale * 1.4, baseScale * 1.5);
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
// StoryItem: An image spiraling up the spine's magnetic rail
// ------------------------------------------------------------------
function StoryItem({ image, index, total, scrollProgressRef, mouseRef }: { image: ShowcaseImage; index: number; total: number; scrollProgressRef: React.MutableRefObject<number>; mouseRef: React.MutableRefObject<{x: number, y: number}> }) {
  const groupRef = useRef<THREE.Group>(null);
  
  // Base dimensions (golden ratio)
  const baseW = 1.618 * 2.6; 
  const baseH = 1.0 * 2.6;

  // The peak focus point of this image in the scroll progress (0 to 1)
  const focusScroll = index / Math.max(1, total - 1);
  
  // A wide overlap window allows multiple images to be on the "rail" at once
  const overlap = 0.45;
  const pauseWindow = 0.1; // Width of the natural slow-down window in the center

  useFrame((state) => {
    if (!groupRef.current) return;
    
    const scroll = scrollProgressRef.current;
    
    // Normalize scroll into a local timeline `t` for this image (-1 to 1)
    const t = (scroll - focusScroll) / overlap;

    // Optimization: if way out of bounds, hide to save render cycles
    if (t < -1.5 || t > 1.5) {
      groupRef.current.visible = false;
      return;
    }
    groupRef.current.visible = true;

    // We map `t` from -1 to +1 to a Y value from -25 to +25
    let activeY = t * 25; 
    let activeScale = 1.0;
    
    // Distance from the perfect center
    const distanceToCenter = Math.abs(t);
    // centerPull is 1 at exactly the center, 0 at the edges
    const centerPull = Math.max(0, 1 - distanceToCenter); 
    
    // SPIRAL MATH: Rotate around the spine as it climbs
    const spiralRotations = 0.6; // Completes 60% of a full orbit from bottom to top
    // At t=0 (center), even index is at -90deg (Left), odd index is at +90deg (Right)
    const baseAngle = index % 2 === 0 ? -Math.PI / 2 : Math.PI / 2;
    // Current angle based on height (t)
    const angle = (t * Math.PI * 2 * spiralRotations) + baseAngle;
    
    const radius = 3.5 - (centerPull * 0.8); // Pull inward closer to the spine at the center
    
    const activeX = Math.sin(angle) * radius;
    // Push the image slightly toward the camera when focused so it clears the spine
    const activeZ = (Math.cos(angle) * radius) + (centerPull * 2.5); 
    
    if (t > -pauseWindow && t < pauseWindow) {
      // FOCUS PHASE (Slowed down beside spine)
      // We don't stop completely, we just drastically slow down the Y movement
      const localT = t / pauseWindow; // -1 to 1 within the window
      activeY = localT * 0.8; // Only climbs 0.8 units during the entire focus phase
      activeScale = 1.08; // Slightly scale up
    } else {
      // CLIMBING PHASE
      if (t <= -pauseWindow) {
        // Entering from below
        const progress = (t + pauseWindow); 
        activeY = progress * 25 - 0.8;
      } else {
        // Exiting above
        const progress = (t - pauseWindow);
        activeY = progress * 25 + 0.8;
      }
      // Smoothly blend the scale back down
      activeScale = 1.0 + (centerPull * 0.08);
    }

    // Apply gentle floating even when paused based on time
    const time = state.clock.getElapsedTime();
    activeY += Math.sin(time * 1.5 + index) * 0.08;

    // Magnetic Rotation: Inherit spine's rotation and add a subtle curve rotation
    // Turns slightly inward to "look" at the spine when far away
    const baseRotY = (activeX < 0 ? 0.3 : -0.3) * (1 - centerPull); 
    
    // Inherit a small percentage of the mouse movement (so it feels physically connected to the spine)
    const targetRotX = mouseRef.current.y * 0.15;
    const targetRotY = baseRotY + (mouseRef.current.x * 0.15);
    const targetRotZ = (activeX < 0 ? -0.05 : 0.05) * centerPull; // Slight tilt when focused

    // Apply strict lerp for smoothness, but keep it high (0.2) so it stops immediately when scrolling stops
    groupRef.current.position.lerp(new THREE.Vector3(activeX, activeY, activeZ), 0.2);
    
    const targetQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(targetRotX, targetRotY, targetRotZ));
    groupRef.current.quaternion.slerp(targetQuat, 0.2);
    
    groupRef.current.scale.lerp(new THREE.Vector3(activeScale, activeScale, activeScale), 0.2);
  });

  return (
    <group ref={groupRef}>
      {/* Soft Glass Backplate / White Border */}
      <RoundedBox 
        args={[baseW + 0.15, baseH + 0.15, 0.05]} 
        radius={0.05} 
        smoothness={4} 
        position={[0, 0, -0.03]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial 
          color="#ffffff" 
          transparent 
          opacity={0.8} 
          roughness={0.2} 
          metalness={0.1}
          clearcoat={1.0}
        />
      </RoundedBox>
      
      {/* Project Image Foreground */}
      <DreiImage
        url={image.imageUrl}
        transparent
        scale={[baseW, baseH]} 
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

  useFrame(() => {
    // The camera maintains absolute focus on the spine.
    const scroll = scrollProgressRef.current;
    
    const camX = Math.sin(scroll * Math.PI) * 0.5; 
    const camY = 0.5 + Math.cos(scroll * Math.PI) * 0.2;
    const camZ = 8.5 + Math.sin(scroll * Math.PI * 2) * 0.3;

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

      {/* Cinematic Particles */}
      <Sparkles count={100} scale={15} size={1.2} speed={0.2} opacity={0.15} color="#ffffff" />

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
