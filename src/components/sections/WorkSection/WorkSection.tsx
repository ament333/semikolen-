"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./WorkSection.module.css";
import { WORK_CATEGORIES, WORK_PROJECTS, WorkCategory } from "@/data/workProjects";
import ModelViewer from "./ModelViewer";

gsap.registerPlugin(ScrollTrigger);

function GlitchTitle({ text }: { text: string }) {
  return (
    <>
      {text.split("").map((ch, i) => (
        <span
          key={i}
          className={styles.glitchChar}
          style={{ "--i": i } as React.CSSProperties}
        >
          {ch === " " ? " " : ch}
        </span>
      ))}
    </>
  );
}

export default function WorkSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const blobRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isTransitioning = useRef(false);
  const reducedMotion = useRef(false);

  const [activeCategory, setActiveCategory] = useState<WorkCategory | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showModel, setShowModel] = useState(false);

  const filtered = useMemo(
    () =>
      activeCategory
        ? WORK_PROJECTS.filter((project) => project.category === activeCategory)
        : WORK_PROJECTS,
    [activeCategory]
  );

  const safeIndex = Math.min(currentIndex, filtered.length - 1);
  const activeProject = filtered[safeIndex];
  const prevProject = filtered[(safeIndex - 1 + filtered.length) % filtered.length];
  const nextProject = filtered[(safeIndex + 1) % filtered.length];

  // Always land back on the flat photo when the active project changes.
  useEffect(() => {
    setShowModel(false);
  }, [activeProject?.id]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedMotion.current = query.matches;
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Scroll-in entrance, matching the reveal treatment used by sibling sections.
  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      const targets = [
        `.${styles.header}`,
        `.${styles.filterSidebar}`,
        `.${styles.cardDeck}`,
      ];

      if (reducedMotion.current) {
        gsap.set(targets, { opacity: 1, y: 0 });
        return;
      }

      gsap.set(targets, { opacity: 0, y: 28 });
      gsap.to(targets, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.1,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  function transitionTo(nextCategory: WorkCategory | null, targetIndex: number) {
    if (isTransitioning.current) return;

    const nextList = nextCategory
      ? WORK_PROJECTS.filter((project) => project.category === nextCategory)
      : WORK_PROJECTS;
    if (nextList.length === 0) return;

    const clampedIndex = ((targetIndex % nextList.length) + nextList.length) % nextList.length;

    const applyState = () => {
      setActiveCategory(nextCategory);
      setCurrentIndex(clampedIndex);
    };

    if (reducedMotion.current) {
      applyState();
      return;
    }

    const blobs = blobRefs.current.filter(Boolean) as HTMLDivElement[];
    const bars = barRefs.current.filter(Boolean) as HTMLDivElement[];
    if (!blobs.length) {
      applyState();
      return;
    }

    isTransitioning.current = true;
    gsap.set(blobs, { opacity: 0, scale: 0 });
    gsap.set(bars, { opacity: 0, scaleY: 0 });

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(blobs, { opacity: 0, scale: 0 });
        gsap.set(bars, { opacity: 0, scaleY: 0 });
        isTransitioning.current = false;
      },
    });

    tl.to(blobs, {
      opacity: 1,
      scale: 1.15,
      duration: 0.5,
      stagger: 0.06,
      ease: "power2.in",
    })
      .to(
        bars,
        {
          opacity: 0.85,
          scaleY: 1,
          duration: 0.16,
          stagger: 0.05,
          ease: "power1.out",
        },
        "<0.1"
      )
      .call(applyState)
      .to({}, { duration: 0.14 })
      .to(bars, {
        opacity: 0,
        scaleY: 0,
        duration: 0.2,
        stagger: 0.04,
      })
      .to(
        blobs,
        {
          opacity: 0,
          scale: 1.6,
          duration: 0.55,
          stagger: 0.05,
          ease: "power2.out",
        },
        "<"
      );
  }

  if (!activeProject) return null;

  return (
    <section ref={sectionRef} className={styles.workSection} id="work">
      <div className={styles.workInner}>
        <div className={styles.header}>
          <div className={styles.metaLabel}>07 // PROJECTS</div>
          <h2 className={styles.title}>OUR WORK</h2>
        </div>

        <div className={styles.stage}>
          <aside className={styles.filterSidebar}>
            <p className={styles.filterHeading}>
              WHAT ARE YOU
              <br />
              LOOKING FOR?
            </p>
            <ul className={styles.filterList}>
              {WORK_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    className={`${styles.filterItem} ${
                      activeCategory === category ? styles.filterItemActive : ""
                    }`}
                    onClick={() => transitionTo(category, 0)}
                  >
                    <span aria-hidden="true">&rarr;</span> {category}
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={styles.resetButton}
              onClick={() => transitionTo(null, 0)}
            >
              SEE ALL WORK ANYWAY
            </button>
          </aside>

          <div className={styles.cardDeck}>
            <button
              type="button"
              className={`${styles.peekCard} ${styles.peekPrev}`}
              style={{ backgroundImage: `url(${prevProject.img})` }}
              onClick={() => transitionTo(activeCategory, safeIndex - 1)}
              aria-label={`Previous project: ${prevProject.name}`}
            />

            <div className={styles.activeCardWrap}>
              <article key={activeProject.id} className={styles.activeCard}>
                <div
                  className={styles.activeCardImage}
                  style={{ backgroundImage: `url(${activeProject.img})` }}
                />
                {activeProject.model && showModel && (
                  <div className={styles.modelViewerWrap}>
                    <ModelViewer url={activeProject.model} className={styles.modelViewerCanvas} />
                  </div>
                )}
                {activeProject.model && (
                  <button
                    type="button"
                    className={styles.modelToggleBtn}
                    onClick={() => setShowModel((value) => !value)}
                  >
                    {showModel ? "VIEW PHOTO" : "VIEW IN 3D"}
                  </button>
                )}
                <div className={styles.activeCardOverlay}>
                  <span className={styles.activeCardTag}>{activeProject.tag}</span>
                  <h3 className={styles.activeCardTitle}>
                    <GlitchTitle text={activeProject.name} />
                  </h3>
                  <p className={styles.activeCardDesc}>{activeProject.desc}</p>
                  <span className={styles.activeCardMeta}>{activeProject.meta}</span>
                  <a
                    className={styles.activeCardLink}
                    href={activeProject.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    VIEW PROJECT <span aria-hidden="true">&rarr;</span>
                  </a>
                </div>
              </article>
            </div>

            <button
              type="button"
              className={`${styles.peekCard} ${styles.peekNext}`}
              style={{ backgroundImage: `url(${nextProject.img})` }}
              onClick={() => transitionTo(activeCategory, safeIndex + 1)}
              aria-label={`Next project: ${nextProject.name}`}
            />
          </div>
        </div>

        <div className={styles.navControls}>
          <button
            type="button"
            className={styles.navArrow}
            onClick={() => transitionTo(activeCategory, safeIndex - 1)}
            aria-label="Previous project"
          >
            &lsaquo;
          </button>
          <span className={styles.navCounter}>
            {String(safeIndex + 1).padStart(2, "0")} / {String(filtered.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            className={styles.navArrow}
            onClick={() => transitionTo(activeCategory, safeIndex + 1)}
            aria-label="Next project"
          >
            &rsaquo;
          </button>
        </div>
      </div>

      <div className={styles.splashOverlay} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            ref={(el) => {
              blobRefs.current[i] = el;
            }}
            className={styles.splashBlob}
          />
        ))}
        {[0, 1].map((i) => (
          <div
            key={i}
            ref={(el) => {
              barRefs.current[i] = el;
            }}
            className={styles.glitchBar}
            style={{ top: i === 0 ? "32%" : "68%" }}
          />
        ))}
      </div>
    </section>
  );
}
