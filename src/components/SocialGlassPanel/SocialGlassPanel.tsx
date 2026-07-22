'use client';
import React, { useRef, useState, useEffect } from 'react';
import gsap from 'gsap';
import styles from './SocialGlassPanel.module.css';

/* ─────────────────────────── Icons ─────────────────────────── */

const InstagramIcon = ({ size = 32 }: { size?: number }) => (
  <svg
    width={size} height={size}
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round"
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const LinkedInIcon = ({ size = 32 }: { size?: number }) => (
  <svg
    width={size} height={size}
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round"
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const XIcon = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

/* ─────────────────────────── Data ─────────────────────────── */

const SOCIALS = [
  {
    id: 'instagram' as const,
    label: 'Instagram',
    handle: '@semikolen_',
    url: 'https://www.instagram.com/semikolen_/',
    image: '/images/social/instagram-bg.jpg',
    fallbackGradient: 'linear-gradient(135deg, #833ab4 0%, #fd1d1d 52%, #fcb045 100%)',
    centerX: '16.67%',
    Icon: InstagramIcon,
  },
  {
    id: 'linkedin' as const,
    label: 'LinkedIn',
    handle: 'semikolen',
    url: 'https://www.linkedin.com/company/semikolen-finishing-school/',
    image: '/images/social/linkedin-bg.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0a66c2 0%, #0077b5 60%, #004a77 100%)',
    centerX: '50%',
    Icon: LinkedInIcon,
  },
  {
    id: 'x' as const,
    label: 'X',
    handle: '@bairuhatech_',
    url: 'https://x.com/i/flow/login?redirect_after_login=%2Fbairuhatech_',
    image: '/images/social/x-bg.jpg',
    fallbackGradient: 'linear-gradient(135deg, #111 0%, #282828 50%, #000 100%)',
    centerX: '83.33%',
    Icon: XIcon,
  },
] as const;

type SocialId = (typeof SOCIALS)[number]['id'];

interface SocialGlassPanelProps {
  onHoverChange?: (platform: 'instagram' | 'linkedin' | 'x' | null) => void;
}

export default function SocialGlassPanel({ onHoverChange }: SocialGlassPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  
  // Static refs for active morphing layers (always in DOM to bypass React render latency)
  const activeBgCircleRef = useRef<HTMLDivElement>(null);
  const activeBgOverlayRef = useRef<HTMLDivElement>(null);
  
  const activeContentRef = useRef<HTMLDivElement>(null);
  const platformNameRef = useRef<HTMLParagraphElement>(null);
  const platformHandleRef = useRef<HTMLParagraphElement>(null);
  
  // Large icon wrapper refs
  const igLogoRef = useRef<HTMLDivElement>(null);
  const liLogoRef = useRef<HTMLDivElement>(null);
  const xLogoRef = useRef<HTMLDivElement>(null);

  // Overlay effects refs
  const sweepRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);
  const smallIconsRef = useRef<HTMLDivElement>(null);
  const activeFloatTween = useRef<gsap.core.Tween | null>(null);

  const [activePlatformState, setActivePlatformState] = useState<SocialId | null>(null);

  // Print preload check for diagnostics on mount
  useEffect(() => {
    SOCIALS.forEach((social) => {
      const img = new Image();
      img.src = social.image;
      img.onload = () => console.log(`Background Loaded: ${social.image}`);
      img.onerror = () => console.warn(`Image Missing: ${social.image}`);
    });
  }, []);

  const getSocial = (id: SocialId | null) => SOCIALS.find((s) => s.id === id);

  const killActiveAnimations = () => {
    gsap.killTweensOf([
      activeBgCircleRef.current,
      activeBgOverlayRef.current,
      activeContentRef.current,
      smallIconsRef.current,
      sweepRef.current,
    ]);
    if (activeFloatTween.current) {
      activeFloatTween.current.kill();
      activeFloatTween.current = null;
    }
  };

  const handleMouseEnter = (id: SocialId) => {
    console.log(`Hovered ${id.charAt(0).toUpperCase() + id.slice(1)}`);
    setActivePlatformState(id);
    if (onHoverChange) {
      onHoverChange(id);
    }
    killActiveAnimations();

    const social = getSocial(id);
    if (!social) return;

    console.log('Animation Started');

    const circleEl = activeBgCircleRef.current;
    const nameEl = platformNameRef.current;
    const handleEl = platformHandleRef.current;

    // Apply background image + fallback gradient on the circle element natively
    if (circleEl) {
      circleEl.style.background = `${social.fallbackGradient}`;
      circleEl.style.backgroundImage = `url("${social.image}")`;
      circleEl.style.backgroundSize = 'cover';
      circleEl.style.backgroundPosition = 'center';
      circleEl.style.backgroundRepeat = 'no-repeat';
    }

    if (nameEl) nameEl.textContent = social.label;
    if (handleEl) handleEl.textContent = social.handle;

    // Show correct large logo, hide others
    if (igLogoRef.current) igLogoRef.current.style.display = id === 'instagram' ? 'block' : 'none';
    if (liLogoRef.current) liLogoRef.current.style.display = id === 'linkedin' ? 'block' : 'none';
    if (xLogoRef.current) xLogoRef.current.style.display = id === 'x' ? 'block' : 'none';

    // 1. Hide the original small icons container immediately (opacity & scale)
    gsap.to(smallIconsRef.current, {
      opacity: 0,
      scale: 0.8,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: true,
    });

    // 2. Prepare dynamic fullscreen active background using scale-up transition from trigger center
    gsap.fromTo(
      circleEl,
      {
        left: social.centerX,
        top: '50%',
        scale: 0,
        opacity: 0,
      },
      {
        scale: 1,
        opacity: 1,
        duration: 0.75,
        ease: 'power2.out',
        overwrite: true,
      }
    );

    // 3. Scale up and fade in the hero logo/details in the center of the panel
    gsap.fromTo(
      activeContentRef.current,
      {
        opacity: 0,
        scale: 0.6,
        y: 20,
      },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.6,
        delay: 0.15,
        ease: 'back.out(1.25)',
        overwrite: true,
        onComplete: () => {
          console.log('Animation Finished');
        },
      }
    );

    // 4. Play standard floating animation on the hero logo/details
    activeFloatTween.current = gsap.to(activeContentRef.current, {
      y: -10,
      duration: 2,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      delay: 0.75,
    });

    // 5. Trigger light sweep overlay
    gsap.fromTo(
      sweepRef.current,
      { x: '-120%', opacity: 0 },
      {
        x: '240%',
        opacity: 0.7,
        duration: 1.1,
        ease: 'power2.inOut',
        overwrite: true,
      }
    );

    // 6. Play particles animation
    createParticles();
  };

  const handleMouseLeave = () => {
    if (!activePlatformState) return;
    const social = getSocial(activePlatformState);
    setActivePlatformState(null);
    if (onHoverChange) {
      onHoverChange(null);
    }
    killActiveAnimations();

    console.log('Animation Started');

    // 1. Collapse active background circle back to scale 0
    if (social && activeBgCircleRef.current) {
      gsap.to(activeBgCircleRef.current, {
        scale: 0,
        opacity: 0,
        duration: 0.55,
        ease: 'power2.in',
        overwrite: true,
      });
    }

    // 2. Hide active card content
    gsap.to(activeContentRef.current, {
      opacity: 0,
      scale: 0.65,
      y: 15,
      duration: 0.35,
      ease: 'power2.in',
      overwrite: true,
    });

    // 3. Restore small icons back to display
    gsap.to(smallIconsRef.current, {
      opacity: 1,
      scale: 1,
      duration: 0.5,
      ease: 'back.out(1.2)',
      overwrite: true,
      onComplete: () => {
        console.log('Animation Finished');
      },
    });

    // 4. Fade sweep out
    gsap.to(sweepRef.current, {
      opacity: 0,
      duration: 0.25,
      overwrite: true,
    });

    // 5. Clean up particles
    if (particlesRef.current) {
      particlesRef.current.innerHTML = '';
    }
  };

  const handleClick = () => {
    if (!activePlatformState) return;
    const social = getSocial(activePlatformState);
    if (social) {
      const capitalized = social.id.charAt(0).toUpperCase() + social.id.slice(1);
      console.log(`Clicked ${capitalized}`);
      window.open(social.url, '_blank', 'noopener,noreferrer');
    }
  };

  const createParticles = () => {
    const container = particlesRef.current;
    if (!container) return;
    container.innerHTML = '';

    for (let i = 0; i < 18; i++) {
      const p = document.createElement('div');
      p.className = styles.particle;
      const size = Math.random() * 4 + 2;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.left = `${Math.random() * 80 + 10}%`;
      p.style.top = `${Math.random() * 80 + 10}%`;
      container.appendChild(p);

      gsap.fromTo(
        p,
        { opacity: 0.8, scale: 1, y: 0, x: 0 },
        {
          y: `-${Math.random() * 80 + 40}px`,
          x: `${(Math.random() - 0.5) * 60}px`,
          opacity: 0,
          scale: Math.random() * 2,
          duration: Math.random() * 1.2 + 0.8,
          ease: 'power1.out',
          onComplete: () => p.remove(),
        }
      );
    }
  };

  return (
    <div
      className={styles.glassPanel}
      ref={panelRef}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      {/* ── Active morphing background container ── */}
      <div className={styles.activeBgContainer}>
        <div className={styles.activeBgCircle} ref={activeBgCircleRef} />
        <div className={styles.dimOverlay} />
      </div>

      {/* ── Interactive zones mapping ── */}
      <div className={styles.interactionZones}>
        {SOCIALS.map((social) => (
          <div
            key={social.id}
            className={styles.zone}
            onMouseEnter={() => handleMouseEnter(social.id)}
          />
        ))}
      </div>

      {/* ── Default state: Small monochrome icons grid ── */}
      <div className={styles.smallIconsContainer} ref={smallIconsRef}>
        {SOCIALS.map((social) => {
          const { id, Icon } = social;
          return (
            <div key={id} className={styles.smallIconWrapper}>
              <Icon size={28} />
            </div>
          );
        })}
      </div>

      {/* ── Expanded state: Large details in center ── */}
      <div className={styles.activeContent} ref={activeContentRef}>
        <div className={styles.bigIconWrap}>
          <div ref={igLogoRef} style={{ display: 'none' }}><InstagramIcon size={64} /></div>
          <div ref={liLogoRef} style={{ display: 'none' }}><LinkedInIcon size={64} /></div>
          <div ref={xLogoRef} style={{ display: 'none' }}><XIcon size={64} /></div>
        </div>
        <p className={styles.platformName} ref={platformNameRef}></p>
        <p className={styles.platformHandle} ref={platformHandleRef}></p>
      </div>

      {/* Visual Effect Overlays */}
      <div className={styles.sweep} ref={sweepRef} />
      <div className={styles.particles} ref={particlesRef} />
      <div className={styles.glassReflection} />
    </div>
  );
}
