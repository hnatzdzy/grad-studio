import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';

// BrowserRouter does not scroll by itself, and the browser's own restoration runs before
// React has drawn the page it goes back to, so it lands on a shorter page and is clamped.
// This component takes over (history.scrollRestoration = 'manual', put back on unmount).
//
// Entries. Every history entry gets an id of its own, kept in history.state next to React
// Router's fields (gsEntry). The browser keeps history.state for a reload and for
// Back/Forward, so the id survives both, while a URL typed in the address bar starts a new
// document with a new id (React Router's location.key is 'default' for every first entry,
// so it cannot tell them apart). Positions are recorded per id on every scroll, and the
// entry each one was opened from is remembered; both go to sessionStorage (last 50).
//
// What happens on a navigation:
// - Back/Forward and reload (POP): the entry's saved position comes back. With no saved
//   position, a #hash scrolls to its section.
// - A link that asks to return to a list (state.returnTo, the K3 links back to /goi): if the
//   page being left was opened from an entry of that same path, that entry's position comes
//   back (and if the package's card, state.returnTo.anchor, is then entirely off screen, it
//   is scrolled into view); otherwise the page scrolls to that card, below the header; if
//   there is no such card, it stays at the top.
// - Any other new path starts at the top; a change of the query only (the Admin inbox's
//   ?conversationId=…) keeps the scroll; a #hash scrolls to its section. A hash that is not
//   valid percent-encoding never throws; it matches nothing and is ignored.
//
// Waiting for content. A position or a section is applied when the page can show it: while
// anything marked data-loading is on the page (AsyncView's loading state) it keeps trying on
// each DOM or size change (MutationObserver, ResizeObserver; no timer loop, no time limit
// while a request is out). Once nothing is loading it stops when the target is reached, or
// when the page has not changed for 1 s (an error, an empty list, a shorter page). It also
// stops at the user's first wheel, touch, pointer or key, and when the route changes.
const STORE = 'gradstudio:scroll';
const ENTRY = 'gsEntry';
const MAX_ENTRIES = 50;
const SETTLE_MS = 1000;
const INPUTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

function readStore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE)) ?? {};
    return {
      positions: new Map(Object.entries(saved.positions ?? {})),
      origins: new Map(Object.entries(saved.origins ?? {})),
    };
  } catch {
    return { positions: new Map(), origins: new Map() };
  }
}

function writeStore({ positions, origins }) {
  const last = (map) => Object.fromEntries([...map].slice(-MAX_ENTRIES));
  try {
    sessionStorage.setItem(
      STORE,
      JSON.stringify({ positions: last(positions), origins: last(origins) }),
    );
  } catch {
    // Storage full or blocked: positions still work for this page load.
  }
}

// The id of the entry on screen, given to it the first time it is seen.
function entryId() {
  const state = window.history.state;
  if (state?.[ENTRY]) return state[ENTRY];
  const id =
    window.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  window.history.replaceState({ ...state, [ENTRY]: id }, '');
  return id;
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

// Calls attempt(loading) now and after every change of the page until it returns true
// (then done()), the page settles, the user takes over or the returned stop() is called.
function whenReady(attempt, done) {
  let settle = 0;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(settle);
    mutations.disconnect();
    sizes.disconnect();
    INPUTS.forEach((type) => window.removeEventListener(type, stop, true));
  };
  const step = () => {
    if (stopped) return;
    const loading = Boolean(document.querySelector('[data-loading]'));
    if (attempt(loading)) {
      stop();
      done?.();
      return;
    }
    window.clearTimeout(settle);
    if (!loading) settle = window.setTimeout(stop, SETTLE_MS);
  };
  const mutations = new MutationObserver(step);
  const sizes = new ResizeObserver(step);
  mutations.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-loading'],
  });
  sizes.observe(document.documentElement);
  INPUTS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
  step();
  return stop;
}

// Scrolls to y as far as the page allows, until it is tall enough and nothing is loading.
function restore(y, done) {
  return whenReady((loading) => {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo(0, Math.min(y, max));
    return !loading && max >= y;
  }, done);
}

// After a list position came back: the card that was open must be on screen.
function showIfHidden(id) {
  const target = id && document.getElementById(id);
  if (!target) return;
  const { top, bottom } = target.getBoundingClientRect();
  if (bottom <= 0 || top >= window.innerHeight) target.scrollIntoView({ block: 'start' });
}

// Scrolls a section into view (its scroll-margin keeps it below the header) once it exists
// and nothing is loading.
function reveal(id, smooth) {
  if (!id) return undefined;
  return whenReady((loading) => {
    const target = document.getElementById(id);
    if (!target || loading) return false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: smooth && !reduced ? 'smooth' : 'auto', block: 'start' });
    return true;
  });
}

export default function ScrollManager() {
  const { pathname, hash, key, state } = useLocation();
  const navigationType = useNavigationType();
  const [store] = useState(readStore);
  const current = useRef(null);
  const lastPath = useRef(null);

  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return undefined;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  // Record the position of the entry on screen. current is switched in the layout effect
  // below, before the new page can fire a scroll event, so a page that is shorter than the
  // previous one never overwrites the previous entry's position.
  useEffect(() => {
    const onScroll = () => {
      if (current.current) store.positions.set(current.current, Math.round(window.scrollY));
    };
    const save = () => writeStore(store);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
    };
  }, [store]);

  // Runs once per navigation (every navigation has a new key), before the browser paints.
  useLayoutEffect(() => {
    const left = current.current;
    const leftPath = lastPath.current;
    const id = entryId();
    current.current = id;
    lastPath.current = pathname;
    if (navigationType !== 'POP' && left) store.origins.set(id, { id: left, path: leftPath });
    writeStore(store);

    if (navigationType === 'POP') {
      const saved = store.positions.get(id);
      if (saved !== undefined) return restore(saved);
      return hash ? reveal(hashId(hash), true) : undefined;
    }

    const returnTo = state?.returnTo;
    if (returnTo) {
      window.scrollTo({ top: 0, left: 0 });
      const from = left && store.origins.get(left);
      if (from && from.path === pathname && store.positions.has(from.id)) {
        return restore(store.positions.get(from.id), () => showIfHidden(returnTo.anchor));
      }
      return reveal(returnTo.anchor, false);
    }
    if (hash) return reveal(hashId(hash), true);
    if (leftPath !== pathname) window.scrollTo({ top: 0, left: 0 });
    return undefined;
  }, [key, pathname, hash, state, navigationType, store]);

  return null;
}
