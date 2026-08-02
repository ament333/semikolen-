"use client";

import React, { useState } from "react";
import styles from "../page.module.css";
import dynamic from "next/dynamic";
import gsap from "gsap";
import SocialGlassPanel from "../../components/SocialGlassPanel/SocialGlassPanel";


interface ContactData {
  tag: string;
  heading: string;
  email: string;
  phone: string;
  headOfficeLabel: string;
  headOfficeText: string;
  branchOfficeLabel: string;
  branchOfficeText: string;
}

export default function ContactSection({ theme, contact }: { theme: "light" | "dark"; contact: ContactData }) {
  const [hoveredSocial, setHoveredSocial] = useState<"instagram" | "linkedin" | "x" | null>(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeName, setResumeName] = useState("");
  const [resumeEmail, setResumeEmail] = useState("");
  const [resumeMessage, setResumeMessage] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  function handleResumeSubmit(e: React.FormEvent) {
    e.preventDefault();

    const subject = `Resume Submission - ${resumeName}`;
    const bodyLines = [
      `Name: ${resumeName}`,
      `Email: ${resumeEmail}`,
      resumeMessage ? `Message: ${resumeMessage}` : null,
      "",
      resumeFile
        ? `Please remember to attach your resume file (${resumeFile.name}) before sending — it can't be attached automatically.`
        : "Please remember to attach your resume file before sending.",
    ].filter(Boolean);

    const mailtoUrl = `mailto:${contact.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyLines.join("\n"))}`;

    window.location.href = mailtoUrl;
    setShowResumeModal(false);
    setResumeName("");
    setResumeEmail("");
    setResumeMessage("");
    setResumeFile(null);
  }

  return (
    <section className={styles.premiumContactSection}>
      {/* Dynamic Screen-Wide Ambient Background */}
      <div
        className={`${styles.premiumContactScreenBg} ${hoveredSocial ? styles.visible : ""}`}
        style={{
          backgroundImage: hoveredSocial ? `url("/images/social/${hoveredSocial}-bg.jpg")` : 'none',
        }}
      />



      <div className={styles.premiumContactContainer}>
        {/* Left Column: Heading and Tag */}
        <div className={styles.premiumContactLeft}>
          <div className={styles.premiumContactTag}>{contact.tag}</div>
          <h2 className={styles.premiumContactHeading}>
            {contact.heading.split("\n").map((line, i, arr) => (
              <React.Fragment key={i}>
                {line}
                {i < arr.length - 1 && <br />}
              </React.Fragment>
            ))}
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
              <a href={`mailto:${contact.email}`} className={styles.premiumEmailLink}>
                {contact.email}
              </a>
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={styles.premiumPhoneLink}>
                {contact.phone}
              </a>
            </div>

            {/* Offices & Locations */}
            <div className={styles.premiumInfoBlock}>
              <div className={styles.premiumInfoLabel}>LOCATIONS</div>
              <div className={styles.premiumOfficeEntry}>
                <span className={styles.premiumOfficeTag}>{contact.headOfficeLabel}</span>
                <p className={styles.premiumLocationText}>{contact.headOfficeText}</p>
              </div>
              <div className={styles.premiumOfficeEntry}>
                <span className={styles.premiumOfficeTag}>{contact.branchOfficeLabel}</span>
                <p className={styles.premiumLocationText}>{contact.branchOfficeText}</p>
              </div>
            </div>
          </div>

          {/* Careers / Resume submission */}
          <button
            type="button"
            className={styles.sendResumeButton}
            onClick={() => setShowResumeModal(true)}
          >
            SEND RESUME <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </div>

      {showResumeModal && (
        <div
          className={styles.resumeModalBackdrop}
          onClick={() => setShowResumeModal(false)}
        >
          <div
            className={styles.resumeModal}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={styles.resumeModalClose}
              onClick={() => setShowResumeModal(false)}
              aria-label="Close"
            >
              &times;
            </button>

            <div className={styles.premiumInfoLabel}>JOIN THE TEAM</div>
            <h3 className={styles.resumeModalTitle}>Send us your resume</h3>

            <form className={styles.resumeForm} onSubmit={handleResumeSubmit}>
              <input
                type="text"
                required
                placeholder="Your name"
                className={styles.resumeInput}
                value={resumeName}
                onChange={(e) => setResumeName(e.target.value)}
              />
              <input
                type="email"
                required
                placeholder="Your email"
                className={styles.resumeInput}
                value={resumeEmail}
                onChange={(e) => setResumeEmail(e.target.value)}
              />
              <textarea
                placeholder="A few words about yourself (optional)"
                className={styles.resumeTextarea}
                value={resumeMessage}
                onChange={(e) => setResumeMessage(e.target.value)}
                rows={3}
              />
              <label className={styles.resumeFileLabel}>
                {resumeFile ? resumeFile.name : "Attach your resume (PDF/DOC)"}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className={styles.resumeFileInput}
                  onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <p className={styles.resumeHint}>
                This opens your email app with everything pre-filled — just attach the file above before hitting send there.
              </p>
              <button type="submit" className={styles.resumeSubmitButton}>
                SEND <span aria-hidden="true">&rarr;</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
