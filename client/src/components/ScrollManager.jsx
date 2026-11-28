import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

// BrowserRouter does not scroll by itself.
// - A new path starts at the top. A change of the query only (the Admin inbox's
//   ?conversationId=…) keeps the scroll, and Back/Forward (POP) leave the browser's own
//   scroll restoration alone.
// - A link with a hash (/#dich-vu) scrolls to that section instead of the top, waiting a
//   few frames for it to be rendered; following the same link again scrolls again.
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (hash || navigationType === 'POP') return;
    window.scrollTo({ top: 0, left: 0 });
  }, [pathname, hash, navigationType]);

  useEffect(() => {
    if (!hash) return undefined;
    const id = decodeURIComponent(hash.slice(1));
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
  }, [hash, key]);

  return null;
}
