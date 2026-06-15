"use client";

import React, { useState } from "react";
import styles from "../page.module.css";
import dynamic from "next/dynamic";
import gsap from "gsap";

const DotLottieReact = dynamic(
  () => import("@lottiefiles/dotlottie-react").then((mod) => mod.DotLottieReact),
  { ssr: false }
);

interface SocialItem {
  name: "Instagram" | "LinkedIn" | "X";
  url: string;
}

const SOCIAL_LINKS: SocialItem[] = [
  { name: "Instagram", url: "https://www.instagram.com/semikolen_/" },
  { name: "LinkedIn", url: "https://www.linkedin.com/company/semikolen-finishing-school/" },
  { name: "X", url: "https://x.com/bairuhatech_" }
];

export default function ContactSection({ theme }: { theme: "light" | "dark" }) {
  const [clickedPlatform, setClickedPlatform] = useState<string | null>(null);

  const handleSocialClick = (e: React.MouseEvent<HTMLAnchorElement>, item: SocialItem) => {
    e.preventDefault();
    if (clickedPlatform) return;
    
    // Open tab synchronously to bypass popup blocker and prevent React re-render cancellation
    window.open(item.url, "_blank");
    
    setClickedPlatform(item.name);
    
    const overlay = document.getElementById("social-zoom-overlay");
    const logoImg = document.getElementById("social-zooming-logo") as HTMLImageElement;
    if (!overlay || !logoImg) return;

    // Set correct source image
    logoImg.src = `/image/${item.name === "X" ? "x.png" : `${item.name}.png`}`;
    
    // Make overlay interactive
    overlay.style.pointerEvents = "auto";

    const tl = gsap.timeline();
    
    // Fade in overlay backdrop
    tl.fromTo(
      overlay,
      { opacity: 0, backdropFilter: "blur(0px)" },
      { opacity: 1, backdropFilter: "blur(12px)", duration: 0.4, ease: "power2.out" }
    );
    
    // Zoom in logo & expand drop shadow glow
    tl.fromTo(
      logoImg,
      { scale: 0.5, opacity: 0 },
      { 
        scale: 3.5, 
        opacity: 1, 
        filter: theme === "dark" 
          ? "brightness(0) invert(1) drop-shadow(0 0 30px rgba(255, 255, 255, 0.75))" 
          : "brightness(0) drop-shadow(0 0 30px rgba(0, 0, 0, 0.35))",
        duration: 0.45, 
        ease: "back.out(1.5)" 
      },
      "<" // start simultaneously
    );

    // Zoom past camera and fade out overlay after 0.9s
    setTimeout(() => {
      const closeTl = gsap.timeline({
        onComplete: () => {
          overlay.style.pointerEvents = "none";
          setClickedPlatform(null);
        }
      });
      closeTl.to(logoImg, { scale: 4.5, opacity: 0, duration: 0.3, ease: "power2.in" });
      closeTl.to(overlay, { opacity: 0, backdropFilter: "blur(0px)", duration: 0.3 }, "<");
    }, 900);
  };

  return (
    <section className={styles.premiumContactSection}>
      {/* Background Lottie Animation */}
      <div className={styles.premiumContactLottieBg}>
        <DotLottieReact
          src="https://lottie.host/0267a337-ec47-4d84-93ff-0264d4fa0ceb/q7JBQzUvD3.lottie"
          loop
          autoplay
        />
      </div>

      <div className={styles.premiumContactContainer}>
        {/* Left Column: Heading and Tag */}
        <div className={styles.premiumContactLeft}>
          <div className={styles.premiumContactTag}>LET'S CRAFT TOGETHER</div>
          <h2 className={styles.premiumContactHeading}>
            Ready to embark<br />
            on a journey<br />
            with us?
          </h2>
        </div>

        {/* Right Column: Interactive Social Links & Text details */}
        <div className={styles.premiumContactRight}>
          <div className={styles.premiumSocialList}>
            {SOCIAL_LINKS.map((item) => {
              const imgName = item.name === "X" ? "x.png" : `${item.name}.png`;
              return (
                <a
                  key={item.name}
                  href={item.url}
                  onClick={(e) => handleSocialClick(e, item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.premiumSocialLogoLink}
                  aria-label={item.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/image/${imgName}`}
                    className={styles.premiumSocialLogoImg}
                    alt={item.name}
                  />
                </a>
              );
            })}
          </div>

          {/* Thin layout divider line */}
          <div className={styles.premiumContactDivider} />

          {/* Contact Details Grid */}
          <div className={styles.premiumContactInfo}>
            {/* Email and Phone */}
            <div className={styles.premiumInfoBlock}>
              <div className={styles.premiumInfoLabel}>INQUIRIES</div>
              <a href="mailto:mail@semikolen.com" className={styles.premiumEmailLink}>
                mail@semikolen.com
              </a>
              <a href="tel:+918281508005" className={styles.premiumPhoneLink}>
                +91 82815 08005
              </a>
            </div>

            {/* Offices & Locations */}
            <div className={styles.premiumInfoBlock}>
              <div className={styles.premiumInfoLabel}>LOCATIONS</div>
              <p className={styles.premiumLocationText}>Calicut, Kerala, India</p>
              <p className={styles.premiumLocationText}>UAE Head Office</p>
            </div>
          </div>
        </div>
      </div>

      {/* Zoom overlay portal container */}
      <div 
        id="social-zoom-overlay" 
        className={styles.premiumBlurBackdrop}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="social-zooming-logo"
          src={undefined}
          className={styles.premiumZoomingLogo}
          alt="Zooming Logo"
        />
      </div>
    </section>
  );
}
