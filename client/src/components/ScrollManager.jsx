import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';

// BrowserRouter does not scroll by itself, and the browser's own restoration runs before
// React has drawn the page it goes back to, so it lands on a shorter page and is clamped.
// This component takes over (history.scrollRestoration = 'manual', put back on unmount):
// - Every history entry keeps its own position, keyed by React Router's location.key and
//   recorded on every scroll. Two visits of /goi are two entries with two positions.
//   Positions also go to sessionStorage, so a reload of an entry comes back to it; the
//   first entry of a page load has no key of its own ('default') and is kept in memory only.
// - Back/Forward (POP) restore the entry's position. If the page is not tall enough yet (K3
//   loads its package first), it tries again on each frame until it is, for at most 3 s,
//   and stops as soon as the user scrolls, taps or presses a key.
// - A new path starts at the top. A change of the query only (the Admin inbox's
//   ?conversationId=…) keeps the scroll.
// - A link with a hash (/#dich-vu), or an entry with a hash and no saved position, scrolls to
//   that section (waiting a few frames for it to be rendered); following the same link again
//   scrolls again. The section's scroll-margin keeps it below the header. A hash that is not
//   valid percent-encoding never throws; it matches nothing and is ignored.
const STORE = 'gradstudio:scroll';
const MAX_ENTRIES = 50;
const WAIT_MS = 3000;
const FIRST_ENTRY = 'default';

function readStore() {
  try {
    return new Map(Object.entries(JSON.parse(sessionStorage.getItem(STORE)) ?? {}));
  } catch {
    return new Map();
  }
}

function writeStore(positions) {
  const kept = [...positions].filter(([key]) => key !== FIRST_ENTRY).slice(-MAX_ENTRIES);
  try {
    sessionStorage.setItem(STORE, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Storage full or blocked: positions still work for this page load.
  }
}

// The element id named by a URL hash. A hash typed or pasted by hand may be badly
// encoded (/#%, /#%E0%A4%A): decodeURIComponent throws on it, so the raw text is tried
// instead, and it simply matches no element.
function hashId(hash) {
  const raw = hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function scrollToHash(hash) {
  const id = hashId(hash);
  if (!id) return undefined;
  let frame = 0;
  let tries = 0;
  const find = () => {
    const target = document.getElementById(id);
    if (target) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    } else if (tries++ < 60) {
      frame = requestAnimationFrame(find);
    }
  };
  frame = requestAnimationFrame(find);
  return () => cancelAnimationFrame(frame);
}

// Scrolls to y once the page is tall enough; until then it scrolls as far as it can.
function restore(y) {
  const started = performance.now();
  let frame = 0;
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const stop = () => {
    cancelAnimationFrame(frame);
    inputs.forEach((type) => window.removeEventListener(type, stop, true));
  };
  const step = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.min(y, Math.max(0, max)));
    if (max >= y || performance.now() - started > WAIT_MS) stop();
    else frame = requestAnimationFrame(step);
  };
  inputs.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
  step();
  return stop;
}

export default function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const [positions] = useState(readStore);
  const current = useRef(key);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return undefined;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  // Record the position of the entry on screen. current is switched in the layout effect
  // below, before the new page can fire a scroll event, so a page that is shorter than
  // the previous one never overwrites the previous entry's position.
  useEffect(() => {
    const onScroll = () => positions.set(current.current, Math.round(window.scrollY));
    const save = () => writeStore(positions);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
    };
  }, [positions]);

  // Runs once per navigation (every navigation has a new key), before the browser paints.
  useLayoutEffect(() => {
    current.current = key;
    writeStore(positions);
    const pathChanged = lastPath.current !== pathname;
    lastPath.current = pathname;

    if (navigationType === 'POP') {
      const saved = positions.get(key);
      if (saved !== undefined) return restore(saved);
      if (hash) return scrollToHash(hash);
      return undefined;
    }
    if (hash) return scrollToHash(hash);
    if (pathChanged) window.scrollTo({ top: 0, left: 0 });
    return undefined;
  }, [key, pathname, hash, navigationType, positions]);

  return null;
}
