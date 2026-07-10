"use client";

import React, { useState } from "react";
import styles from "../page.module.css";
import dynamic from "next/dynamic";
import gsap from "gsap";
import SocialGlassPanel from "../../components/SocialGlassPanel/SocialGlassPanel";

const DotLottieReact = dynamic(
  () => import("@lottiefiles/dotlottie-react").then((mod) => mod.DotLottieReact),
  { ssr: false }
);

export default function ContactSection({ theme }: { theme: "light" | "dark" }) {
  const [hoveredSocial, setHoveredSocial] = useState<"instagram" | "linkedin" | "x" | null>(null);

  return (
    <section className={styles.premiumContactSection}>
      {/* Dynamic Screen-Wide Ambient Background */}
      <div
        className={`${styles.premiumContactScreenBg} ${hoveredSocial ? styles.visible : ""}`}
        style={{
          backgroundImage: hoveredSocial ? `url("/images/social/${hoveredSocial}-bg.jpg")` : 'none',
        }}
      />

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
            READY TO EMBARK<br />
            ON A JOURNEY<br />
            WITH US?
          </h2>
        </div>

        {/* Right Column: Interactive Social Links & Text details */}
        <div className={styles.premiumContactRight}>
          <div className={styles.premiumSocialList}>
            <SocialGlassPanel onHoverChange={setHoveredSocial} />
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

    </section>
  );
}
