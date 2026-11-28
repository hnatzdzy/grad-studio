import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import MaskHeading from './MaskHeading.jsx';
import Reveal from './Reveal.jsx';
import { GALLERY_FILTERS, galleryShots } from './homeAssets.js';

// Decorative photo strip (export: Gallery). It shows kinds of shoots; it is not a
// booking's photos and the Gia đình and Cặp đôi filters are not services.
// Same as the export: five filters with a 300 ms fade, slices where the active one opens
// to 60 % of the strip (at most 380 px) and the others are desaturated, hover opens a
// slice, autoplay every 3 s that stops on hover, a line that follows the active slice,
// a "Xem" bubble that follows the mouse, a caption with a chip and a title.
// Added: each slice is a button (tap and focus open it too), arrow keys move along the
// strip, previous/next buttons, and a pause button for the autoplay, which also stops
// while focus is inside the strip.
const MAX_ACTIVE = 380;
const FADE_MS = 300;
const AUTOPLAY_MS = 3000;

export default function Gallery() {
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState('Tất cả');
  const [items, setItems] = useState(() => galleryShots('Tất cả'));
  const [fading, setFading] = useState(false);
  const [active, setActive] = useState(6);
  const [hover, setHover] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [playing, setPlaying] = useState(() => !reduced);
  const [width, setWidth] = useState(0);
  const strip = useRef(null);
  const cursor = useRef(null);
  const slices = useRef([]);
  const fadeTimer = useRef(0);
  const count = items.length;
  const running = playing && !hover && !focusInside;

  useEffect(() => {
    const element = strip.current;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(fadeTimer.current), []);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setActive((a) => (a + 1) % count), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [running, count]);

  const changeFilter = (next) => {
    if (next === filter) return;
    setFilter(next);
    setFading(true);
    window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(
      () => {
        const shots = galleryShots(next);
        setItems(shots);
        setActive((a) => Math.min(a, shots.length - 1));
        setFading(false);
      },
      reduced ? 0 : FADE_MS,
    );
  };

  const go = (index, focus = false) => {
    const next = (index + count) % count;
    setActive(next);
    if (focus) slices.current[next]?.focus();
  };

  const onKeyDown = (event) => {
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key in moves) {
      event.preventDefault();
      go(active + moves[event.key], true);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      go(event.key === 'Home' ? 0 : count - 1, true);
    }
  };

  const onPointerMove = (event) => {
    if (event.pointerType !== 'mouse') return;
    const bubble = cursor.current;
    bubble.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -50%)`;
  };

  // Narrow screens: the open photo takes 60 % of the strip, so slices never go negative.
  const openWidth = Math.min(MAX_ACTIVE, Math.round(width * 0.6));
  const slice = count > 1 ? (width - openWidth) / (count - 1) : 0;
  const current = items[Math.min(active, count - 1)];
  const activeLeft = active * slice;
  const lineX = activeLeft + openWidth / 2;
  const captionWidth = Math.max(0, Math.min(480, width - 32));
  const pad = width < 768 ? 16 : 64;
  const captionLeft = Math.max(16, Math.min(Math.max(activeLeft, pad), width - captionWidth - pad));

  return (
    <section id="thu-vien" className="f1-gallery" aria-labelledby="f1-gallery-title">
      {width > 0 && (
        <div className="f1-gallery-line" aria-hidden="true" style={{ left: `${lineX}px` }} />
      )}

      <div className="f1-wrap f1-gallery-head">
        <div>
          <Reveal>
            <p className="f1-eyebrow f1-eyebrow-light">Thư viện ảnh</p>
          </Reveal>
          <MaskHeading
            id="f1-gallery-title"
            className="f1-display"
            lines={[
              'Khoảnh khắc',
              <>
                <em>đã chụp</em> tại GradStudio
              </>,
            ]}
          />
          <p className="f1-note f1-note-light">
            Ảnh minh họa cho từng loại buổi chụp, tạo bằng AI, không phải ảnh khách thật.
          </p>
        </div>
        <div className="f1-gallery-tools">
          <div className="f1-chips" role="group" aria-label="Lọc theo loại ảnh">
            {GALLERY_FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                className="f1-chip"
                aria-pressed={filter === name}
                onClick={() => changeFilter(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="f1-chip f1-chip-play"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Dừng tự chuyển ảnh' : 'Phát tự chuyển ảnh'}
          >
            <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span> {playing ? 'Dừng' : 'Phát'}
          </button>
        </div>
      </div>

      <div
        ref={strip}
        className={`f1-strip${fading ? ' is-fading' : ''}`}
        role="group"
        aria-label="Dải ảnh minh họa. Dùng phím mũi tên để xem từng ảnh."
        onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(true)}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setHover(false)}
        onPointerMove={onPointerMove}
        onFocus={() => setFocusInside(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocusInside(false);
        }}
        onKeyDown={onKeyDown}
      >
        {width > 0 &&
          items.map((shot, i) => {
            const on = i === active;
            return (
              <button
                key={`${filter}-${shot.key}`}
                ref={(element) => {
                  slices.current[i] = element;
                }}
                type="button"
                className={`f1-slice${on ? ' is-on' : ''}`}
                style={{ width: `${on ? openWidth : slice}px` }}
                tabIndex={on ? 0 : -1}
                aria-pressed={on}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
              >
                <img
                  src={shot.src}
                  alt={shot.alt}
                  style={{ width: `${openWidth}px` }}
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                />
                <span className="f1-slice-frame" aria-hidden="true" />
              </button>
            );
          })}
      </div>

      <div className="f1-gallery-caption-row" aria-live={running ? 'off' : 'polite'}>
        {current && width > 0 && (
          <div
            className="f1-gallery-caption"
            style={{ left: `${captionLeft}px`, width: `${captionWidth}px` }}
          >
            <div key={`${filter}-${active}`} className="f1-bubble-in">
              <p className="f1-gallery-chip">{current.category}</p>
              <p className="f1-gallery-title">{current.title}</p>
            </div>
          </div>
        )}
      </div>

      <div className="f1-wrap f1-gallery-foot">
        <div className="f1-gallery-steps">
          <button type="button" className="f1-chip" onClick={() => go(active - 1)}>
            <span aria-hidden="true">←</span> Ảnh trước
          </button>
          <button type="button" className="f1-chip" onClick={() => go(active + 1)}>
            Ảnh sau <span aria-hidden="true">→</span>
          </button>
        </div>
        <p className="f1-note f1-note-light">
          Đây là ảnh minh họa theo loại buổi chụp; trang thư viện đầy đủ chưa có trên web.
        </p>
      </div>

      <div ref={cursor} className={`f1-cursor${hover ? ' is-on' : ''}`} aria-hidden="true">
        Xem
      </div>
    </section>
  );
}
