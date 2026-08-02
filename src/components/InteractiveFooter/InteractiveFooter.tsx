import React, { useRef, useState } from 'react';
import styles from './InteractiveFooter.module.css';

export default function InteractiveFooter({ tagline }: { tagline: string }) {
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
          <span>{tagline}</span>
        </div>
      </div>


    </footer>
  );
}
