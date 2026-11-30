import { useSyncExternalStore } from 'react';

// True while the visitor asks for less motion (prefers-reduced-motion: reduce).
// Effects that run by themselves (autoplay, parallax, falling) check it; controls stay.
const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
