import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion.js';

// Becomes true once the element has been seen (IntersectionObserver), then stays true,
// so each block animates in once. Under reduced motion it is true at once.
export function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, seen]);

  return { ref, inView: seen || reduced, reduced };
}
