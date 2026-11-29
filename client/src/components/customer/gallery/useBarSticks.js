import { useEffect, useState } from 'react';

// Whether the K11 bar may stick to the bottom of the window (below 80rem). It sticks while it
// takes at most half of the height left under the page's sticky header, so the photos always
// keep at least as much room as the bar. With large text on a short window (360 px, text at
// 200 %, 800 px high: header 129 px, bar 443 to 491 px) it would cover most of the photos, so
// it then scrolls with the page where it stands. Sticky and static give the bar the same box,
// so the switch moves nothing and scrolls nothing.
//
// The window's size and the header's height (text size) are measured afresh. A change of the
// bar's own content (a draft, a save error, the lock) can only release it, never pin it again,
// so ticking a photo does not make the bar come and go. Sizes are read on resize only: a
// ResizeObserver on the bar and the header and the window's resize event, all removed on
// unmount. No polling.
export default function useBarSticks(bar) {
  const [sticks, setSticks] = useState(true);

  useEffect(() => {
    if (!bar) return undefined;
    const header = document.querySelector('header');
    const fits = () => {
      const barHeight = bar.offsetHeight;
      if (!barHeight) return null; // the bar is hidden from 80rem
      let headerHeight = 0;
      if (header) {
        const { position } = getComputedStyle(header);
        if (position === 'sticky' || position === 'fixed') headerHeight = header.offsetHeight;
      }
      return barHeight <= (window.innerHeight - headerHeight) / 2;
    };
    const measure = () => {
      const result = fits();
      if (result !== null) setSticks(result);
    };
    const release = () => {
      if (fits() === false) setSticks(false);
    };
    measure();
    let barObserver = null;
    let headerObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      barObserver = new ResizeObserver(release);
      barObserver.observe(bar);
      if (header) {
        headerObserver = new ResizeObserver(measure);
        headerObserver.observe(header);
      }
    }
    window.addEventListener('resize', measure);
    return () => {
      barObserver?.disconnect();
      headerObserver?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [bar]);

  return sticks;
}
