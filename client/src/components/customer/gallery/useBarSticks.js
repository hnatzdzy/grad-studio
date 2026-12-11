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

  // Keyboard focus on this page stays clear of the sticky site header and of the bar while the
  // bar sticks. The browser's focus scrolling does not know either covers the page: a photo's
  // check box or zoom button that Tab reaches inside the window but under one of them stayed
  // hidden. gallery.css gives the page a scroll padding measured here whenever a size changes
  // (a message, a wrap, the text size, a resize): --cu-g-header-room, the sticky header's
  // height, and --cu-g-bar-room, the bar's height while it sticks and shows (none when it is
  // static, or hidden from 80rem). The header is measured, not assumed: a top padding taller
  // than the header made Chrome scroll controls that were already in full view.
  // The browser still leaves a control where it is when part of it shows, so a control that
  // keyboard focus reaches partly under the header, or partly under the bar's real box (only
  // when the bar shows), or that the bar grows over while it has focus (the limit message
  // after a tick), is brought into view within that padding. A control already in full view
  // is not scrolled, and focus by mouse or touch (not :focus-visible) is left where it is.
  // The listener, the observers and both properties go when the page goes.
  useEffect(() => {
    if (!bar) return undefined;
    const root = document.documentElement;
    const header = document.querySelector('header');
    const headerBottom = () => {
      if (!header) return 0;
      const { position } = getComputedStyle(header);
      return position === 'sticky' || position === 'fixed'
        ? header.getBoundingClientRect().bottom
        : 0;
    };
    const reveal = (el) => {
      if (!el?.matches?.(':focus-visible') || bar.contains(el) || !bar.parentElement?.contains(el))
        return;
      const box = el.getBoundingClientRect();
      // Chrome's block 'nearest' leaves a control that is inside the window but under the bar,
      // so the edge is named: 'end' and 'start' keep to the scroll padding.
      if (bar.offsetHeight > 0) {
        const cover = bar.getBoundingClientRect();
        if (box.bottom > cover.top && box.top < cover.bottom) {
          el.scrollIntoView({ block: 'end' });
          return;
        }
      }
      if (box.top < headerBottom()) el.scrollIntoView({ block: 'start' });
    };
    let last = 0;
    const update = () => {
      const top = headerBottom();
      if (top > 0) root.style.setProperty('--cu-g-header-room', `${top}px`);
      else root.style.removeProperty('--cu-g-header-room');
      const height = sticks ? bar.offsetHeight : 0;
      if (height > 0) root.style.setProperty('--cu-g-bar-room', `${height}px`);
      else root.style.removeProperty('--cu-g-bar-room');
      const grew = last > 0 && height > last;
      last = height;
      if (grew) reveal(document.activeElement);
    };
    const focused = (event) => reveal(event.target);
    update();
    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      observer.observe(bar);
      if (header) observer.observe(header);
    }
    window.addEventListener('resize', update);
    document.addEventListener('focusin', focused);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', focused);
      root.style.removeProperty('--cu-g-header-room');
      root.style.removeProperty('--cu-g-bar-room');
    };
  }, [bar, sticks]);

  return sticks;
}
