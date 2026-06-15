"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, useGLTF, useAnimations, Environment } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";

// Inner scene controller that handles the useFrame loop and animations
function SceneContent({
  theme,
  setTheme,
}: {
  theme: "light" | "dark";
  setTheme: (t: "light" | "dark") => void;
}) {
  const { camera } = useThree();

  // Load all GLB models from workspace public folder
  const { scene: robotScene, animations: robotAnims, nodes: robotNodes } = useGLTF("/models/robot.glb");
  const { scene: lampScene } = useGLTF("/models/lamp.glb");
  const { scene: monitorScene } = useGLTF("/models/monitor.glb");
  const { scene: keyboardScene } = useGLTF("/models/keyboard.glb");
  const { scene: mouseScene } = useGLTF("/models/mouse.glb");
  const { scene: mugScene } = useGLTF("/models/mug.glb");
  const { scene: plantScene } = useGLTF("/models/plant.glb");

  // References to bones and assets for animation
  const robotRef = useRef<THREE.Group>(null);
  const robotLeftEyeRef = useRef<THREE.Mesh>(null);
  const robotRightEyeRef = useRef<THREE.Mesh>(null);
  const robotMoodRef = useRef<"idle" | "switching">("idle");
  const robotHomePose = useMemo(
    () => ({
      position: new THREE.Vector3(-0.72, -0.52, 0.02),
      rotation: new THREE.Euler(0, 0.32, 0),
      scale: new THREE.Vector3(86, 86, 86),
    }),
    []
  );

  // useAnimations for default Idle skeletal movements
  const { actions } = useAnimations(robotAnims, robotRef);

  // Lamp switch reference (lever)
  const lampSwitchRef = useRef<THREE.Group>(null);
  const lampLightRef = useRef<THREE.PointLight>(null);
  const lampBulbRef = useRef<THREE.Mesh>(null);

  // Sunlight / ambient lighting references
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const monitorGlowLightRef = useRef<THREE.PointLight>(null);

  // Interactive gadget and particles
  const gadgetRef = useRef<THREE.Mesh>(null);
  const steamParticlesRef = useRef<THREE.Points>(null);

  // Mouse vector tracking
  const mouse = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  // Animation lock state
  const [isAnimatingSwitch, setIsAnimatingSwitch] = useState(false);

  // 1. Mouse coordinate tracking for parallax and robot eye follow
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // 2. Play default Idle animation
  useEffect(() => {
    if (actions && actions["Idle"]) {
      actions["Idle"].reset().fadeIn(0.2).play();
    }
    return () => {
      if (actions && actions["Idle"]) actions["Idle"].stop();
    };
  }, [actions]);

  // 3. Custom LED Eyes mounting onto the robot's Head bone
  useEffect(() => {
    if (robotNodes.Head) {
      // Create left glowing LED eye (unscaled local coordinates matching visor face)
      const leftEye = new THREE.Mesh(
        new THREE.SphereGeometry(0.0023, 24, 24),
        new THREE.MeshBasicMaterial({ color: "#7CA7FF", toneMapped: false })
      );
      leftEye.name = "customLeftEye";
      leftEye.position.set(-0.0042, 0.0035, 0.0078);

      // Create right glowing LED eye
      const rightEye = new THREE.Mesh(
        new THREE.SphereGeometry(0.0023, 24, 24),
        new THREE.MeshBasicMaterial({ color: "#7CA7FF", toneMapped: false })
      );
      rightEye.name = "customRightEye";
      rightEye.position.set(0.0042, 0.0035, 0.0078);

      // Clean up previous instances to avoid leaks or hot-reloading duplicates
      const existingLeft = robotNodes.Head.getObjectByName("customLeftEye");
      const existingRight = robotNodes.Head.getObjectByName("customRightEye");
      if (existingLeft) robotNodes.Head.remove(existingLeft);
      if (existingRight) robotNodes.Head.remove(existingRight);

      // Parent the custom eyes directly to the Head bone
      robotNodes.Head.add(leftEye);
      robotNodes.Head.add(rightEye);

      robotLeftEyeRef.current = leftEye;
      robotRightEyeRef.current = rightEye;
    }
  }, [robotNodes.Head]);

  // 4. Setup material customization traversals
  useEffect(() => {
    const isDark = theme === "dark";

    // Customize robot skin
    robotScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m, index) => {
          if (m) {
            if (m.name === "Main") {
              // Satin white casing material
              const mainMat = new THREE.MeshPhysicalMaterial({
                color: isDark ? "#F3F6FF" : "#FFFFFF",
                roughness: 0.24,
                metalness: 0.05,
                clearcoat: 0.85,
                clearcoatRoughness: 0.13,
                sheen: 0.35,
                sheenColor: new THREE.Color(isDark ? "#7CA7FF" : "#F7F1E8"),
              });
              if (Array.isArray(child.material)) child.material[index] = mainMat;
              else child.material = mainMat;
            } else if (m.name === "Grey") {
              // Warm bronze/metallic joints accents
              const greyMat = new THREE.MeshStandardMaterial({
                color: "#C89F7A",
                roughness: 0.2,
                metalness: 0.92,
                emissive: isDark ? "#1B2A44" : "#2A160C",
                emissiveIntensity: isDark ? 0.18 : 0.04,
              });
              if (Array.isArray(child.material)) child.material[index] = greyMat;
              else child.material = greyMat;
            } else if (m.name === "Black") {
              // Glossy reflective black visor
              const blackMat = new THREE.MeshPhysicalMaterial({
                color: isDark ? "#080C14" : "#121419",
                roughness: 0.08,
                metalness: 0.95,
                clearcoat: 1.0,
                clearcoatRoughness: 0.03,
                emissive: "#7CA7FF",
                emissiveIntensity: isDark ? 0.18 : 0.08,
              });
              if (Array.isArray(child.material)) child.material[index] = blackMat;
              else child.material = blackMat;
            }
          }
        });
      }
    });

    // Customize lamp metal pole
    lampScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material = new THREE.MeshStandardMaterial({
          color: isDark ? "#2C3345" : "#8C6E53",
          roughness: 0.3,
          metalness: 0.88,
        });
      }
    });

    // Customize office monitor casing
    monitorScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material = new THREE.MeshStandardMaterial({
          color: isDark ? "#22293B" : "#1C202A",
          roughness: 0.2,
          metalness: 0.8,
        });
      }
    });

    // Customize keyboard
    keyboardScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material = new THREE.MeshStandardMaterial({
          color: isDark ? "#2C3345" : "#D6CABA",
          roughness: 0.5,
          metalness: 0.15,
        });
      }
    });

    // Customize mouse
    mouseScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material = new THREE.MeshStandardMaterial({
          color: isDark ? "#7CA7FF" : "#1B1F2A",
          roughness: 0.3,
          metalness: 0.65,
        });
      }
    });

    // Customize coffee mug
    mugScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material = new THREE.MeshPhysicalMaterial({
          color: isDark ? "#2C3345" : "#E4D4C2",
          roughness: 0.15,
          clearcoat: 1.0,
        });
      }
    });

    // Customize plant and vase
    plantScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.name.includes("vase") || child.name.includes("Vase")) {
          child.material = new THREE.MeshStandardMaterial({
            color: "#F7F1E8",
            roughness: 0.85,
            metalness: 0.05,
          });
        } else {
          child.material = new THREE.MeshStandardMaterial({
            color: isDark ? "#3B4257" : "#A67B5B", // Technological green leaves
            roughness: 0.65,
            metalness: 0.1,
          });
        }
      }
    });
  }, [theme, robotScene, lampScene, monitorScene, keyboardScene, mouseScene, mugScene, plantScene]);

  // 5. Sync lighting intensities dynamically based on active theme
  useEffect(() => {
    const isDark = theme === "dark";
    if (lampLightRef.current) {
      lampLightRef.current.intensity = isDark ? 0.2 : 12;
      lampLightRef.current.color.set(isDark ? "#2A456F" : "#FFF5E6");
    }
    if (lampBulbRef.current) {
      const mat = lampBulbRef.current.material as THREE.MeshStandardMaterial;
      mat.emissive.set(isDark ? "#122A50" : "#FFD8A8");
      mat.emissiveIntensity = isDark ? 0.1 : 2.5;
    }
    if (sunLightRef.current) {
      sunLightRef.current.intensity = isDark ? 0.35 : 1.8;
      sunLightRef.current.color.set(isDark ? "#3F567F" : "#FFF8EE");
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = isDark ? 0.22 : 0.85;
      ambientLightRef.current.color.set(isDark ? "#1E2B45" : "#FFF8EE");
    }
    if (monitorGlowLightRef.current) {
      monitorGlowLightRef.current.intensity = isDark ? 5.0 : 1.2;
    }
    if (lampSwitchRef.current) {
      lampSwitchRef.current.rotation.x = isDark ? 0.6 : -0.6;
    }
  }, [theme]);

  const applyThemeTransition = (nextTheme: "light" | "dark") => {
    const isNextDark = nextTheme === "dark";

    if (lampLightRef.current) {
      lampLightRef.current.color.set(isNextDark ? "#2A456F" : "#FFF5E6");
    }
    if (lampBulbRef.current) {
      (lampBulbRef.current.material as THREE.MeshStandardMaterial).emissive.set(
        isNextDark ? "#122A50" : "#FFD8A8"
      );
    }
    if (sunLightRef.current) {
      sunLightRef.current.color.set(isNextDark ? "#3F567F" : "#FFF8EE");
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.color.set(isNextDark ? "#1E2B45" : "#FFF8EE");
    }

    setTheme(nextTheme);

    gsap.to(lampLightRef.current, {
      intensity: isNextDark ? 0.2 : 12,
      duration: 0.65,
      ease: "power2.out",
    });
    if (lampBulbRef.current) {
      gsap.to(lampBulbRef.current.material, {
        emissiveIntensity: isNextDark ? 0.1 : 2.5,
        duration: 0.65,
        ease: "power2.out",
      });
    }
    gsap.to(sunLightRef.current, {
      intensity: isNextDark ? 0.35 : 1.8,
      duration: 0.9,
      ease: "power2.inOut",
    });
    gsap.to(ambientLightRef.current, {
      intensity: isNextDark ? 0.22 : 0.85,
      duration: 0.9,
      ease: "power2.inOut",
    });
    gsap.to(monitorGlowLightRef.current, {
      intensity: isNextDark ? 5.0 : 1.2,
      duration: 0.9,
      ease: "power2.inOut",
    });
  };

  const playRobotClip = (name: string, fade = 0.18) => {
    const action = actions?.[name];
    if (!action) return null;
    action.reset().fadeIn(fade).play();
    return action;
  };

  // 6. Premium mascot switch sequence via GSAP and the GLB rig
  const handleToggleSwitch = () => {
    if (isAnimatingSwitch) return;
    setIsAnimatingSwitch(true);
    robotMoodRef.current = "switching";

    const nextTheme = theme === "light" ? "dark" : "light";
    const isNextDark = nextTheme === "dark";

    const head = robotNodes.Head;
    const body = robotNodes.Body;
    const torso = robotNodes.Torso;
    const shoulderR = robotNodes["Shoulder.R"];
    const upperArmR = robotNodes["UpperArm.R"];
    const lowerArmR = robotNodes["LowerArm.R"];
    const palmR = robotNodes["Palm1.R"] || robotNodes["Palm2.R"] || robotNodes["Palm3.R"];
    const indexR = robotNodes["Index.R"];
    const middleR = robotNodes["Middle1.R"];
    const ringR = robotNodes["Ring1.R"];
    const upperLegL = robotNodes["UpperLeg.L"];
    const upperLegR = robotNodes["UpperLeg.R"];
    const lowerLegL = robotNodes["LowerLeg.L"];
    const lowerLegR = robotNodes["LowerLeg.R"];

    actions?.Idle?.fadeOut(0.2);
    const walkingAction = playRobotClip("Walking", 0.16);

    const tl = gsap.timeline({
      onComplete: () => {
        walkingAction?.fadeOut(0.25);
        actions?.Idle?.reset().fadeIn(0.35).play();
        robotMoodRef.current = "idle";
        setIsAnimatingSwitch(false);
      },
    });

    if (robotRef.current) {
      tl.to(
        robotRef.current.position,
        {
          x: robotHomePose.position.x + 0.05,
          y: robotHomePose.position.y + 0.035,
          z: robotHomePose.position.z,
          duration: 0.22,
          ease: "power2.out",
        },
        0
      );
      tl.to(
        robotRef.current.rotation,
        {
          y: 0.58,
          z: -0.035,
          duration: 0.52,
          ease: "power3.out",
        },
        0.04
      );
      tl.to(
        robotRef.current.position,
        {
          x: -0.48,
          y: robotHomePose.position.y,
          z: -0.02,
          duration: 0.82,
          ease: "power2.inOut",
        },
        0.5
      );
      tl.to(
        robotRef.current.rotation,
        {
          y: 0.78,
          z: 0.025,
          duration: 0.68,
          ease: "power2.inOut",
        },
        0.56
      );
      tl.to(
        robotRef.current.position,
        {
          y: robotHomePose.position.y + 0.035,
          duration: 0.18,
          repeat: 3,
          yoyo: true,
          ease: "sine.inOut",
        },
        0.56
      );
    }

    if (head) {
      tl.to(
        head.rotation,
        {
          y: 0.82,
          x: -0.18,
          z: 0.08,
          duration: 0.5,
          ease: "power3.out",
        },
        0
      );
      tl.to(
        head.rotation,
        {
          y: 0.9,
          x: -0.08,
          duration: 0.28,
          ease: "power2.out",
        },
        1.18
      );
    }

    if (body) {
      tl.to(body.rotation, { z: -0.06, x: 0.05, duration: 0.55, ease: "power2.out" }, 0.38);
      tl.to(body.rotation, { z: 0.04, x: -0.03, duration: 0.48, ease: "sine.inOut" }, 0.82);
    }
    if (torso) {
      tl.to(torso.rotation, { y: -0.12, z: -0.08, duration: 0.62, ease: "power2.out" }, 0.72);
    }
    if (upperLegL && upperLegR && lowerLegL && lowerLegR) {
      tl.to(upperLegL.rotation, { x: "+=0.18", duration: 0.28, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.58);
      tl.to(upperLegR.rotation, { x: "-=0.14", duration: 0.28, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.58);
      tl.to(lowerLegL.rotation, { x: "-=0.16", duration: 0.28, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.58);
      tl.to(lowerLegR.rotation, { x: "+=0.14", duration: 0.28, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.58);
    }

    if (shoulderR && upperArmR && lowerArmR) {
      tl.to(shoulderR.rotation, { x: 0.28, y: -0.26, z: -0.58, duration: 0.48, ease: "power3.out" }, 1.08);
      tl.to(upperArmR.rotation, { x: -0.72, y: 0.98, z: -1.38, duration: 0.58, ease: "power3.out" }, 1.1);
      tl.to(lowerArmR.rotation, { x: 0.18, y: 0.62, z: -0.46, duration: 0.58, ease: "power3.out" }, 1.16);
      tl.to(upperArmR.rotation, { x: -0.88, duration: 0.16, yoyo: true, repeat: 1, ease: "power1.inOut" }, 1.78);
      tl.to(lowerArmR.rotation, { x: 0.02, y: 0.78, duration: 0.16, yoyo: true, repeat: 1, ease: "power1.inOut" }, 1.78);
    }
    if (palmR) {
      tl.to(palmR.rotation, { x: -0.18, y: 0.42, z: 0.32, duration: 0.4, ease: "power2.out" }, 1.28);
    }
    [indexR, middleR, ringR].forEach((finger, index) => {
      if (!finger) return;
      tl.to(
        finger.rotation,
        {
          x: `+=${0.18 + index * 0.04}`,
          duration: 0.18,
          yoyo: true,
          repeat: 1,
          ease: "power1.inOut",
        },
        1.78
      );
    });

    if (lampSwitchRef.current) {
      tl.to(
        lampSwitchRef.current.rotation,
        {
          x: isNextDark ? 0.6 : -0.6,
          duration: 0.16,
          ease: "power1.inOut",
          onStart: () => applyThemeTransition(nextTheme),
        },
        1.84
      );
    }

    if (head) {
      tl.to(head.rotation, { y: 0.42, x: -0.03, z: 0.02, duration: 0.5, ease: "power2.inOut" }, 2.1);
      tl.to(head.rotation, { x: 0, y: 0, z: 0, duration: 0.62, ease: "power2.inOut" }, 2.62);
    }
    if (shoulderR && upperArmR && lowerArmR) {
      tl.to(
        [shoulderR.rotation, upperArmR.rotation, lowerArmR.rotation],
        {
          x: 0,
          y: 0,
          z: 0,
          duration: 0.58,
          stagger: 0.04,
          ease: "power2.inOut",
        },
        2.08
      );
    }
    if (palmR) {
      tl.to(palmR.rotation, { x: 0, y: 0, z: 0, duration: 0.5, ease: "power2.inOut" }, 2.12);
    }
    if (torso) {
      tl.to(torso.rotation, { x: 0, y: 0, z: 0, duration: 0.58, ease: "power2.inOut" }, 2.22);
    }
    if (body) {
      tl.to(body.rotation, { x: 0, y: 0, z: 0, duration: 0.58, ease: "power2.inOut" }, 2.24);
    }
    if (robotRef.current) {
      tl.to(
        robotRef.current.position,
        {
          x: robotHomePose.position.x,
          y: robotHomePose.position.y,
          z: robotHomePose.position.z,
          duration: 0.74,
          ease: "power2.inOut",
        },
        2.28
      );
      tl.to(
        robotRef.current.rotation,
        {
          y: robotHomePose.rotation.y,
          z: robotHomePose.rotation.z,
          duration: 0.74,
          ease: "power2.inOut",
        },
        2.28
      );
    }
  };

  // 7. Frame-based updates: blinking, mouse tracking, mug steam
  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();

    // Mouse lerps for camera parallax
    mouse.current.x += (mouse.current.targetX - mouse.current.x) * 0.08;
    mouse.current.y += (mouse.current.targetY - mouse.current.y) * 0.08;

    // A. Camera response to mouse movement
    camera.position.x += (mouse.current.x * 1.3 - camera.position.x) * 0.05;
    camera.position.y += (mouse.current.y * 1.0 + 1.8 - camera.position.y) * 0.05;
    camera.lookAt(0, 0.45, 0);

    // B. Mascot idle breathing, weight shift, and natural cursor awareness
    if (robotRef.current && robotMoodRef.current === "idle") {
      const breath = Math.sin(elapsed * 1.65);
      const slowLook = Math.sin(elapsed * 0.38);
      robotRef.current.position.y = robotHomePose.position.y + breath * 0.014;
      robotRef.current.rotation.y = robotHomePose.rotation.y + mouse.current.x * 0.08 + slowLook * 0.025;
      robotRef.current.rotation.z = Math.sin(elapsed * 1.1) * 0.018;
      robotRef.current.scale.set(
        robotHomePose.scale.x * (1 - breath * 0.002),
        robotHomePose.scale.y * (1 + breath * 0.004),
        robotHomePose.scale.z * (1 - breath * 0.002)
      );
    }

    if (robotNodes.Body && robotMoodRef.current === "idle") {
      robotNodes.Body.rotation.z += (Math.sin(elapsed * 0.92) * 0.035 - robotNodes.Body.rotation.z) * 0.08;
      robotNodes.Body.rotation.x += (Math.cos(elapsed * 0.74) * 0.025 - robotNodes.Body.rotation.x) * 0.08;
    }

    if (robotNodes.Head && robotMoodRef.current === "idle") {
      const glance = Math.sin(elapsed * 0.55) * 0.075;
      const targetHeadY = mouse.current.x * 0.34 + 0.13 + glance;
      const targetHeadX = -mouse.current.y * 0.22 + Math.sin(elapsed * 0.72) * 0.035;
      const targetHeadZ = -mouse.current.x * 0.035;
      robotNodes.Head.rotation.y += (targetHeadY - robotNodes.Head.rotation.y) * 0.12;
      robotNodes.Head.rotation.x += (targetHeadX - robotNodes.Head.rotation.x) * 0.12;
      robotNodes.Head.rotation.z += (targetHeadZ - robotNodes.Head.rotation.z) * 0.1;
    }

    // C. LED eyes parallax shift inside visor screen & expressive blinking
    if (robotLeftEyeRef.current && robotRightEyeRef.current) {
      const blinkTimer = elapsed % 4.6;
      const isBlinking = blinkTimer < 0.09 || (blinkTimer > 0.22 && blinkTimer < 0.28);
      const eyeScaleY = isBlinking ? 0.12 : 1 + Math.sin(elapsed * 2.2) * 0.04;

      if (isBlinking) {
        robotLeftEyeRef.current.scale.y += (0.12 - robotLeftEyeRef.current.scale.y) * 0.42;
        robotRightEyeRef.current.scale.y += (0.12 - robotRightEyeRef.current.scale.y) * 0.42;
      } else {
        robotLeftEyeRef.current.scale.y += (eyeScaleY - robotLeftEyeRef.current.scale.y) * 0.18;
        robotRightEyeRef.current.scale.y += (eyeScaleY - robotRightEyeRef.current.scale.y) * 0.18;
      }

      const eyeGlow = theme === "dark" ? "#7CA7FF" : "#68A1FF";
      (robotLeftEyeRef.current.material as THREE.MeshBasicMaterial).color.set(eyeGlow);
      (robotRightEyeRef.current.material as THREE.MeshBasicMaterial).color.set(eyeGlow);

      if (robotMoodRef.current === "idle") {
        const eyeOffsetX = mouse.current.x * 0.001;
        const eyeOffsetY = mouse.current.y * 0.00085;
        robotLeftEyeRef.current.position.x = -0.0042 + eyeOffsetX;
        robotLeftEyeRef.current.position.y = 0.0035 + eyeOffsetY;
        robotRightEyeRef.current.position.x = 0.0042 + eyeOffsetX;
        robotRightEyeRef.current.position.y = 0.0035 + eyeOffsetY;
      } else {
        robotLeftEyeRef.current.position.x += (-0.0035 - robotLeftEyeRef.current.position.x) * 0.16;
        robotRightEyeRef.current.position.x += (0.0049 - robotRightEyeRef.current.position.x) * 0.16;
        robotLeftEyeRef.current.position.y += (0.0038 - robotLeftEyeRef.current.position.y) * 0.16;
        robotRightEyeRef.current.position.y += (0.0038 - robotRightEyeRef.current.position.y) * 0.16;
      }
    }

    // D. Steam Particles rising from Coffee Mug
    if (steamParticlesRef.current) {
      const posArr = steamParticlesRef.current.geometry.attributes.position.array as Float32Array;
      const count = posArr.length / 3;
      for (let i = 0; i < count; i++) {
        posArr[i * 3 + 1] += 0.0055; // rise Y
        posArr[i * 3] += Math.sin(elapsed * 3.5 + i) * 0.0012; // drift X
        if (posArr[i * 3 + 1] > 0.85) {
          posArr[i * 3 + 1] = -0.1; // reset height
          posArr[i * 3] = -1.3 + (Math.random() - 0.5) * 0.12; // reset X mug center
        }
      }
      steamParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // E. Tech gadget rotating dodecahedron
    if (gadgetRef.current) {
      gadgetRef.current.rotation.y = elapsed * 0.45;
      gadgetRef.current.rotation.x = elapsed * 0.2;
    }
  });

  const blackTechMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#181A22",
        roughness: 0.35,
        metalness: 0.6,
      }),
    []
  );

  return (
    <>
      {/* ── REALISTIC ENVIRONMENT REFLECTIONS & METALLIC LIGHTING ── */}
      <Environment files="/models/studio.hdr" />
      <ambientLight ref={ambientLightRef} />
      <directionalLight
        ref={sunLightRef}
        position={[6, 10, 8]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
      />

      {/* Soft mascot fill light */}
      <pointLight
        ref={monitorGlowLightRef}
        position={[-0.4, 0.55, 1.4]}
        color="#7CA7FF"
        distance={5}
        castShadow
      />

      {/* Reference-style round display base */}
      <mesh position={[-0.08, -0.64, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.78, 1.88, 0.18, 96]} />
        <meshPhysicalMaterial
          color={theme === "dark" ? "#161B26" : "#2A2824"}
          roughness={0.32}
          metalness={0.35}
          clearcoat={0.8}
          clearcoatRoughness={0.18}
        />
      </mesh>
      <mesh position={[-0.08, -0.53, 0.01]} receiveShadow>
        <cylinderGeometry args={[1.6, 1.68, 0.035, 96]} />
        <meshStandardMaterial
          color={theme === "dark" ? "#232B3D" : "#E9DDCB"}
          roughness={0.58}
          metalness={0.05}
        />
      </mesh>

      {/* ── 3D MODEL PLACEMENTS (GLB MODELS) ── */}

      {/* 1. VINTAGE STREET LAMP */}
      <primitive object={lampScene} position={[0.5, -0.52, -0.18]} scale={[0.082, 0.082, 0.082]} />

      {/* Street Lamp Bulb & PointLight source (procedurally mounted inside lantern) */}
      <group position={[0.5, -0.52, -0.18]}>
        <mesh ref={lampBulbRef} position={[-0.3 / 0.082, 1.88 / 0.082, 0]}>
          <sphereGeometry args={[0.065 / 0.082, 16, 16]} />
          <meshStandardMaterial color="#FFF2D4" toneMapped={false} />
          <pointLight
            ref={lampLightRef}
            distance={15}
            castShadow
            shadow-mapSize-width={512}
            shadow-mapSize-height={512}
            shadow-bias={-0.0005}
          />
        </mesh>
      </group>

      {/* PHYSICAL MECHANICAL SWITCH BOX (mounted on lamp pole) */}
      <group
        position={[0.5, 0.34, -0.1]}
        onClick={(e) => {
          e.stopPropagation();
          handleToggleSwitch();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.classList.add("hovering-link");
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.classList.remove("hovering-link");
        }}
      >
        {/* Switch Housing */}
        <mesh castShadow>
          <boxGeometry args={[0.075, 0.125, 0.08]} />
          <primitive object={blackTechMaterial} />
        </mesh>
        {/* Mechanical Switch Lever */}
        <group ref={lampSwitchRef} position={[0.038, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.09, 8]} />
            <meshStandardMaterial color="#C89F7A" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
        {/* Switch labels indicatory details */}
        <mesh position={[0, 0.08, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.06, 0.02]} />
          <meshBasicMaterial color="#7CA7FF" opacity={theme === "dark" ? 0.85 : 0.2} transparent />
        </mesh>
        {/* Click helper hitbox */}
        <mesh visible={false}>
          <sphereGeometry args={[0.26]} />
        </mesh>
      </group>

      {/* 2. FRIENDLY PIXAR-STYLE ROBOT */}
      <primitive
        ref={robotRef}
        object={robotScene}
        position={robotHomePose.position}
        rotation={robotHomePose.rotation}
        scale={robotHomePose.scale}
      />

      {/* 3. MONITOR WITH DYNAMIC ROTATING TEXT */}
      <group position={[-0.8, -0.5, -0.4]} rotation={[0, 0.3, 0]}>
        <primitive object={monitorScene} scale={[2.0, 2.0, 2.0]} />
        {/* HTML display projection */}
        <Html
          position={[0, 0.46, 0.015]}
          transform
          occlude
          distanceFactor={1.1}
          style={{ pointerEvents: "none" }}
        >
          <MonitorDisplay index={0} theme={theme} />
        </Html>
      </group>

      {/* 4. MECHANICAL KEYBOARD & MOUSE */}
      <primitive
        object={keyboardScene}
        position={[-0.8, -0.49, 0.15]}
        rotation={[0, 0.25, 0]}
        scale={[1.8, 1.8, 1.8]}
      />
      <primitive
        object={mouseScene}
        position={[-0.15, -0.49, 0.25]}
        rotation={[0, 0.1, 0]}
        scale={[0.05, 0.05, 0.05]}
      />

      {/* 5. COFFEE MUG WITH WARM STEAM */}
      <group position={[-1.3, -0.5, 0.6]}>
        <primitive object={mugScene} scale={[1.8, 1.8, 1.8]} />
        {/* Steam particles rising from the cup */}
        <points ref={steamParticlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[
                new Float32Array(
                  Array.from({ length: 36 }, (_, idx) =>
                    idx % 3 === 1
                      ? -0.1 + Math.random() * 0.4
                      : -1.3 + (Math.random() - 0.5) * 0.12
                  )
                ),
                3,
              ]}
            />
          </bufferGeometry>
          <pointsMaterial
            color={theme === "dark" ? "#7CA7FF" : "#C89F7A"}
            size={0.022}
            transparent
            opacity={0.35}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>

      {/* 6. TECHNOLOGY GADGETS */}
      <mesh ref={gadgetRef} position={[0.85, -0.36, 0.45]} castShadow>
        <dodecahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial
          color={theme === "dark" ? "#7CA7FF" : "#C89F7A"}
          wireframe
          roughness={0.2}
          metalness={0.9}
        />
      </mesh>
      {/* Gadget Stand Base */}
      <mesh position={[0.85, -0.48, 0.45]} castShadow>
        <cylinderGeometry args={[0.15, 0.16, 0.03, 16]} />
        <primitive object={blackTechMaterial} />
      </mesh>

      {/* 7. SMALL PLANT */}
      <primitive object={plantScene} position={[1.4, -0.5, 0.4]} scale={[1.6, 1.6, 1.6]} />

      {/* ── 8. VOLUMETRIC BLUR INNOVATION CITY BACKGROUND ── */}
      <group position={[0, 1.2, -13.5]}>
        {/* Building 1 (Left) */}
        <mesh position={[-6.2, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 6.0, 1.5]} />
          <meshStandardMaterial color={theme === "dark" ? "#1F2536" : "#EFE5D8"} roughness={0.75} />
        </mesh>
        {/* Building 1 windows */}
        {theme === "dark" && (
          <group position={[-6.2, 1.0, 0.76]}>
            {Array.from({ length: 4 }).map((_, r) =>
              Array.from({ length: 2 }).map((_, c) => (
                <mesh key={`b1-${r}-${c}`} position={[(c - 0.5) * 0.6, (r - 1.5) * 1.0, 0]}>
                  <planeGeometry args={[0.2, 0.35]} />
                  <meshBasicMaterial color="#FFD8A8" toneMapped={false} />
                </mesh>
              ))
            )}
          </group>
        )}

        {/* Building 2 (Center back) */}
        <mesh position={[-2.4, 3.2, -2.5]} castShadow>
          <boxGeometry args={[2.5, 9.0, 2.0]} />
          <meshStandardMaterial color={theme === "dark" ? "#151B27" : "#E4D4C2"} roughness={0.8} />
        </mesh>
        {theme === "dark" && (
          <group position={[-2.4, 3.2, -1.49]}>
            {Array.from({ length: 6 }).map((_, r) =>
              Array.from({ length: 3 }).map((_, c) => (
                <mesh key={`b2-${r}-${c}`} position={[(c - 1) * 0.5, (r - 2.5) * 1.1, 0]}>
                  <planeGeometry args={[0.18, 0.4]} />
                  <meshBasicMaterial
                    color={Math.random() > 0.3 ? "#7CA7FF" : "#FFE5C4"}
                    toneMapped={false}
                  />
                </mesh>
              ))
            )}
          </group>
        )}

        {/* Building 3 (Technology Tower) */}
        <mesh position={[1.8, 2.5, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 8.2, 2.0]} />
          <meshStandardMaterial color={theme === "dark" ? "#1C2232" : "#D6CABA"} roughness={0.65} />
        </mesh>
        {/* Neon detailing on tower */}
        <mesh position={[1.8, 2.5, 0.52]}>
          <planeGeometry args={[0.04, 7.8]} />
          <meshBasicMaterial color={theme === "dark" ? "#7CA7FF" : "#A67B5B"} toneMapped={false} />
        </mesh>
        {theme === "dark" && (
          <group position={[1.8, 2.5, 0.52]}>
            {Array.from({ length: 5 }).map((_, r) =>
              Array.from({ length: 2 }).map((_, c) => (
                <mesh key={`b3-${r}-${c}`} position={[(c - 0.5) * 0.7, (r - 2) * 1.3, 0.01]}>
                  <planeGeometry args={[0.22, 0.45]} />
                  <meshBasicMaterial color="#FFD59A" toneMapped={false} />
                </mesh>
              ))
            )}
          </group>
        )}

        {/* Building 4 (Right side tower) */}
        <mesh position={[5.8, 0.8, -1.0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 5.2, 1.6]} />
          <meshStandardMaterial color={theme === "dark" ? "#222A3E" : "#EFE5D8"} roughness={0.7} />
        </mesh>
        {theme === "dark" && (
          <group position={[5.8, 0.8, -0.19]}>
            {Array.from({ length: 3 }).map((_, r) =>
              Array.from({ length: 2 }).map((_, c) => (
                <mesh key={`b4-${r}-${c}`} position={[(c - 0.5) * 0.6, (r - 1) * 1.2, 0]}>
                  <planeGeometry args={[0.18, 0.35]} />
                  <meshBasicMaterial color="#7CA7FF" toneMapped={false} />
                </mesh>
              ))
            )}
          </group>
        )}
      </group>

      {/* PHYSICAL TRANSFUSIVE GLASS BLUR PLANE (Volumetric depth blur) */}
      <mesh position={[0, 0.8, -6.5]}>
        <planeGeometry args={[25, 14]} />
        <meshPhysicalMaterial
          color={theme === "dark" ? "#1A1F2B" : "#F7F1E8"}
          transparent
          opacity={0.65}
          roughness={0.48}
          transmission={0.88}
          thickness={3.5}
        />
      </mesh>
    </>
  );
}

// Subcomponent: Monitor display rotating text
function MonitorDisplay({ index, theme }: { index: number; theme: "light" | "dark" }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const data = [
    { site: "SEMIKOLEN.IO", label: "Software Engineering" },
    { site: "SEMIKOLEN.AI", label: "Artificial Intelligence" },
    { site: "SEMIKOLEN.ORG", label: "Technology Education" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % data.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        width: "240px",
        height: "150px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: theme === "dark" ? "#0F121C" : "#F5EFE6",
        borderRadius: "8px",
        fontFamily: "var(--font-mono), monospace",
        color: theme === "dark" ? "#F7F1E8" : "#1e1b18",
        padding: "20px",
        textAlign: "center",
        border: `1px solid ${theme === "dark" ? "rgba(124, 167, 255, 0.15)" : "rgba(166, 123, 91, 0.2)"}`,
        boxShadow: "inset 0 0 20px rgba(0, 0, 0, 0.8)",
        transition: "background 0.8s ease, color 0.8s ease, border-color 0.8s ease",
        overflow: "hidden",
      }}
    >
      {/* Scanline indicator effect */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background:
            "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))",
          backgroundSize: "100% 4px, 6px 100%",
          pointerEvents: "none",
          zIndex: 10,
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          transform: "translateZ(0)",
        }}
      >
        {data.map((item, idx) => (
          <div
            key={item.site}
            style={{
              display: currentIndex === idx ? "block" : "none",
              animation: "fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
          >
            <h3
              style={{
                fontSize: "1.1rem",
                fontWeight: 900,
                letterSpacing: "0.05em",
                color: theme === "dark" ? "#7CA7FF" : "#A67B5B",
                marginBottom: "6px",
                textShadow: theme === "dark" ? "0 0 8px rgba(124, 167, 255, 0.6)" : "none",
              }}
            >
              {item.site}
            </h3>
            <p
              style={{
                fontSize: "0.75rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                opacity: 0.8,
              }}
            >
              {item.label}
            </p>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

// Primary Export Wrapper
export default function HeroScene({
  theme,
  setTheme,
}: {
  theme: "light" | "dark";
  setTheme: (t: "light" | "dark") => void;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        minHeight: "450px",
        maxHeight: "680px",
        position: "relative",
      }}
    >
      <Canvas
        shadows
        camera={{ position: [0, 1.8, 4.5], fov: 45 }}
        style={{ background: "transparent" }}
        gl={{ antialias: true, alpha: true }}
      >
        <SceneContent theme={theme} setTheme={setTheme} />
      </Canvas>
    </div>
  );
}

// Preload GLB models to eliminate loading latencies
useGLTF.preload("/models/robot.glb");
useGLTF.preload("/models/lamp.glb");
useGLTF.preload("/models/monitor.glb");
useGLTF.preload("/models/keyboard.glb");
useGLTF.preload("/models/mouse.glb");
useGLTF.preload("/models/mug.glb");
useGLTF.preload("/models/plant.glb");
