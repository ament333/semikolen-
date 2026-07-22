"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./CoursesSection.module.css";
import { courses } from "@/data/courses";

gsap.registerPlugin(ScrollTrigger);

const CX = 320;
const CY = 150;
const RX = 250;
const RY = 100;
const VIEWBOX_W = 640;
const VIEWBOX_H = 300;

function polar(theta: number) {
  return {
    x: CX + RX * Math.cos(theta),
    y: CY + RY * Math.sin(theta),
  };
}

export default function CoursesSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const labelRefs = useRef<(SVGTextElement | null)[]>([]);
  const groupRefs = useRef<(SVGGElement | null)[]>([]);
  const centerReadoutRef = useRef<SVGTextElement | null>(null);
  const mobileItemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const idleUpdateFn = useRef<(() => void) | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 880px)", () => {
        const lines = lineRefs.current;
        const dots = dotRefs.current;
        const labels = labelRefs.current;

        if (prefersReducedMotion) {
          lines.forEach((line) => {
            if (!line) return;
            gsap.set(line, { attr: { "stroke-dashoffset": 0 } });
          });
          dots.forEach((dot) => {
            if (!dot) return;
            gsap.set(dot, { attr: { r: 3 } });
          });
          gsap.set(labels, { opacity: 0 });
        } else {
          lines.forEach((line) => {
            if (!line) return;
            const len = line.getTotalLength();
            line.setAttribute("stroke-dasharray", String(len));
            gsap.set(line, { attr: { "stroke-dashoffset": len } });
          });
          gsap.set(dots, { attr: { r: 0 } });
          gsap.set(labels, { opacity: 0 });
        }

        function startIdleRotation() {
          if (prefersReducedMotion) return;
          let angle = 0;
          const baseAngles = courses.map(
            (_, i) => ((-90 + i * (360 / courses.length)) * Math.PI) / 180
          );
          const update = () => {
            angle += 0.0025 * gsap.ticker.deltaRatio(60);
            baseAngles.forEach((base, i) => {
              const theta = base + angle;
              const { x: nx, y: ny } = polar(theta);
              lineRefs.current[i]?.setAttribute("x2", String(nx));
              lineRefs.current[i]?.setAttribute("y2", String(ny));
              dotRefs.current[i]?.setAttribute("cx", String(nx));
              dotRefs.current[i]?.setAttribute("cy", String(ny));
              const lx = nx + Math.cos(theta) * 20;
              const ly = ny + Math.sin(theta) * 20 + 3;
              labelRefs.current[i]?.setAttribute("x", String(lx));
              labelRefs.current[i]?.setAttribute("y", String(ly));
            });
          };
          gsap.ticker.add(update);
          idleUpdateFn.current = update;
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            once: true,
          },
          onComplete: startIdleRotation,
        });

        if (prefersReducedMotion) {
          // Simple fade-in of labels with no rotation or staggered line drawing
          tl.to(labels, {
            opacity: 1,
            duration: 0.8,
            ease: "power2.out",
          });
        } else {
          tl.to(lines, {
            attr: { "stroke-dashoffset": 0 },
            duration: 0.7,
            ease: "power3.out",
            stagger: 0.07,
          })
            .to(
              dots,
              {
                attr: { r: 3 },
                duration: 0.4,
                ease: "back.out(2)",
                stagger: 0.07,
              },
              "<0.3"
            )
            .to(labels, { opacity: 1, duration: 0.5, stagger: 0.07 }, "<0.05");
        }

        return () => {
          if (idleUpdateFn.current) {
            gsap.ticker.remove(idleUpdateFn.current);
            idleUpdateFn.current = null;
          }
        };
      });

      mm.add("(max-width: 879px)", () => {
        if (prefersReducedMotion) {
          gsap.set(mobileItemRefs.current, { opacity: 0 });
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 80%",
              once: true,
            },
          });
          tl.to(mobileItemRefs.current, {
            opacity: 1,
            duration: 0.8,
            ease: "power2.out",
          });
        } else {
          gsap.set(mobileItemRefs.current, { opacity: 0, y: 16 });
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 80%",
              once: true,
            },
          });
          tl.to(mobileItemRefs.current, {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: "power2.out",
            stagger: 0.05,
          });
        }

        return () => {};
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const activeIndexRef = useRef<number | null>(null);

  function handleClick(i: number, name: string) {
    const prev = activeIndexRef.current;
    if (prev === i) {
      // Toggle off if clicking the already active node
      groupRefs.current[i]?.classList.remove(styles.isActive);
      if (centerReadoutRef.current) {
        centerReadoutRef.current.textContent = "OUR COURSES";
      }
      activeIndexRef.current = null;
    } else {
      // Toggle off previous
      if (prev !== null) {
        groupRefs.current[prev]?.classList.remove(styles.isActive);
      }
      // Toggle on new
      groupRefs.current[i]?.classList.add(styles.isActive);
      if (centerReadoutRef.current) {
        centerReadoutRef.current.textContent = name;
      }
      activeIndexRef.current = i;
    }
  }

  return (
    <section className={styles.coursesContainer} ref={sectionRef}>
      <div className={styles.coursesInner}>
        <div className={styles.header}>
          <div className={styles.metaLabel}>07 // ACADEMICS</div>
          <h2 className={styles.title}>OUR COURSES</h2>
        </div>

        <div className={styles.diagramWrap}>
          <svg
            className={styles.diagramSvg}
            viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
          >
            <text
              x={CX}
              y={CY - 6}
              textAnchor="middle"
              className={styles.centerGlyph}
            >
              ;
            </text>
            <text
              ref={centerReadoutRef}
              x={CX}
              y={CY + 20}
              textAnchor="middle"
              className={styles.centerReadout}
            >
              OUR COURSES
            </text>

            {courses.map((course, i) => {
              const theta =
                ((-90 + i * (360 / courses.length)) * Math.PI) / 180;
              const { x: nx, y: ny } = polar(theta);
              const lx = nx + Math.cos(theta) * 20;
              const ly = ny + Math.sin(theta) * 20 + 3;

              return (
                <g
                  key={course.id}
                  ref={(el) => {
                    groupRefs.current[i] = el;
                  }}
                  className={styles.nodeGroup}
                >
                  <line
                    ref={(el) => {
                      lineRefs.current[i] = el;
                    }}
                    x1={CX}
                    y1={CY}
                    x2={nx}
                    y2={ny}
                    className={styles.connector}
                  />
                  <circle
                    ref={(el) => {
                      dotRefs.current[i] = el;
                    }}
                    cx={nx}
                    cy={ny}
                    r={0}
                    className={styles.node}
                  />
                  <text
                    ref={(el) => {
                      labelRefs.current[i] = el;
                    }}
                    x={lx}
                    y={ly}
                    className={styles.nodeLabel}
                  >
                    {course.name}
                  </text>
                  <circle
                    cx={nx}
                    cy={ny}
                    r={16}
                    className={styles.hitArea}
                    onClick={() => handleClick(i, course.name)}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <div className={styles.mobileList}>
          {courses.map((course, i) => (
            <div
              key={course.id}
              ref={(el) => {
                mobileItemRefs.current[i] = el;
              }}
              className={styles.mobileChip}
            >
              {course.name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
