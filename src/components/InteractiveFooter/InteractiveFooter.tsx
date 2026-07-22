import React, { useRef, useState } from 'react';
import styles from './InteractiveFooter.module.css';

export default function InteractiveFooter() {
  const footerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <footer 
      className={styles.editorialFooter}
      ref={footerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.footerInteractiveArea}>
        <div className={styles.giantText}>
          <span>let's collaborate</span>
        </div>
      </div>


    </footer>
  );
}
