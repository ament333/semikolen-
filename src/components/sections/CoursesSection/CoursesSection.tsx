import React from 'react';
import styles from './CoursesSection.module.css';

const coursesRow1 = [
  "SOFTWARE AUTOMATION", 
  "MEAN STACK", 
  "MERN STACK", 
  "DIGITAL MARKETING", 
  "KIDS CODING", 
  "REACT NATIVE"
];

const coursesRow2 = [
  "UI/UX DESIGN", 
  "DEVOPS", 
  "ARTIFICIAL INTELLIGENCE", 
  "SOFTWARE TESTING", 
  "PROMPT ENGINEERING", 
  "WEB DESIGNING"
];

export default function CoursesSection() {
  return (
    <section className={styles.coursesContainer}>
      <div className={styles.coursesInner}>
        <div className={styles.header}>
          <div className={styles.metaLabel}>07 // ACADEMICS</div>
          <h2 className={styles.title}>OUR COURSES</h2>
        </div>

        <div className={styles.marqueeWrapper}>
          {/* Row 1 - Moves Left */}
          <div className={styles.marqueeRow}>
            <div className={`${styles.marqueeTrack} ${styles.trackLeft}`}>
              {/* Duplicate the array twice for seamless infinite scroll */}
              {[...coursesRow1, ...coursesRow1, ...coursesRow1].map((course, idx) => (
                <div key={`r1-${idx}`} className={styles.courseChip}>
                  {course}
                </div>
              ))}
            </div>
          </div>

          {/* Row 2 - Moves Right */}
          <div className={styles.marqueeRow}>
            <div className={`${styles.marqueeTrack} ${styles.trackRight}`}>
              {[...coursesRow2, ...coursesRow2, ...coursesRow2].map((course, idx) => (
                <div key={`r2-${idx}`} className={styles.courseChip}>
                  {course}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
