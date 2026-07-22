import { useState, useEffect } from "react";
import Lenis from "lenis";

export function useLenis() {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkInstance = () => {
      const globalLenis = (window as any).lenis;
      if (globalLenis) {
        setLenis(globalLenis);
        return true;
      }
      return false;
    };

    // If already initialized
    if (checkInstance()) return;

    // Otherwise, poll until it's loaded
    const timer = setInterval(() => {
      if (checkInstance()) {
        clearInterval(timer);
      }
    }, 100);

    return () => clearInterval(timer);
  }, []);

  return lenis;
}
