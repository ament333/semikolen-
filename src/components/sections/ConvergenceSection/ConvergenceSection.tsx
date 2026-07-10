import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import styles from './ConvergenceSection.module.css';

gsap.registerPlugin(ScrollTrigger);

export default function ConvergenceSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // Only run on client after mount
    const ctx = gsap.context(() => {
      // 4 screens worth of scrolling for the sequence
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: '+=400%',
          scrub: true,
          pin: true,
        }
      });

      // 1. Intro fades out and moves up slightly
      tl.to(introRef.current, {
        y: -100,
        opacity: 0,
        duration: 1,
        ease: "power1.inOut"
      });

      // 2. Sequence each text block
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        
        // Appear from below
        tl.fromTo(card,
          { y: 100, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, ease: "power2.out" }
        );
        
        // Hold on screen (a little longer for readability)
        tl.to(card, { opacity: 1, duration: 1.5 });
        
        // Disappear moving up
        tl.to(card, { 
          y: -100, 
          opacity: 0, 
          duration: 1, 
          ease: "power2.in" 
        });
      });
      
      // Force ScrollTrigger to recalculate all positions because previous sections (like the 3D spine) 
      // might have added large pin-spacers after this component's initial mount.
      setTimeout(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      }, 200);
      
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const cards = [
    {
      num: "01 // SYSTEMS",
      title: "Expertise",
      desc: "Decades of combined experience in software engineering, AI algorithms, and digital education models."
    },
    {
      num: "02 // FUTURES",
      title: "Innovation",
      desc: "We stay ahead of the curve by aggressively adopting, training, and building inside emerging Web3 and ML technologies."
    },
    {
      num: "03 // CONTEXT",
      title: "Community",
      desc: "A deep commitment to open-source collaboration, student growth, and continuous lifelong technical learning."
    }
  ];

  return (
    <section className={styles.convergenceContainer} ref={containerRef}>
      {/* Dark gradient overlay for text readability over parallax bg */}
      <div className={styles.convergenceOverlay} />

      <div className={styles.stickyArea}>
        {/* Intro Screen */}
        <div className={styles.introScreen} ref={introRef}>
          <div className={styles.massiveNumber}>08</div>
          <div className={styles.metaLabel}>MISSION THESIS // CORE VALUES</div>
          <h1 className={styles.massiveTitle}>CONVERGENCE</h1>
        </div>

        {/* The Text Cards */}
        {cards.map((item, index) => (
          <div 
            key={index} 
            className={styles.cardText}
            ref={(el) => { cardRefs.current[index] = el; }}
          >
            <div className={styles.thesisNum}>{item.num}</div>
            <h3 className={styles.thesisTitle}>{item.title}</h3>
            <p className={styles.thesisDesc}>{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
