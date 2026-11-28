import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import MaskHeading from './MaskHeading.jsx';
import Reveal from './Reveal.jsx';
import { AI_NOTE, initials } from './format.js';
import { FACE_OBJECTS, FACE_PORTRAITS } from './homeAssets.js';

// Grid of tiles (export: FacesGrid): object photos, AI portraits and initials. Tiles near
// the pointer grow up to 3× and lose their sepia while neighbours are pushed away; a click
// opens the picture large in a dialog.
// Identity rule: an AI portrait is captioned with the kind of shoot and "Ảnh minh họa,
// tạo bằng AI", never with a name. Only the initials tiles carry a reviewer's name, from
// the reviews of GET /api/catalogue, and they never show a face.
// Contrast: the initials tiles keep full opacity in every state (only the photos fade
// at rest), and their tone pairs keep 4.5:1 under the rest filter.
// Added: one Tab stop for the grid, arrow keys move between tiles and focusing a tile
// magnifies it like the pointer does; the dialog is a modal <dialog> (focus stays in it,
// Escape and Đóng close it) and focus returns to the tile.
// Who magnifies: a mouse or pen moving over the grid, and keyboard focus (:focus-visible,
// so also the tile focus returns to after Escape). A tap does not: it opens the dialog,
// and the focus a tap or a click leaves on a tile (or gives back after Đóng) is not
// keyboard focus, so the tile stays at rest instead of staying grown under the finger.
// Geometry: a grown or pushed tile is kept inside the grid's own box, so an edge tile at
// 3× never reaches past the section and the page never scrolls sideways.
const MAX_SCALE = 3;
const BASE = 1 / MAX_SCALE;

const TONES = [
  { bg: 'var(--sand)', text: 'var(--brand-dark)' },
  { bg: 'var(--f1-gold)', text: 'var(--ink)' },
  { bg: 'var(--brand)', text: 'var(--on-brand)' },
  { bg: 'var(--f1-warm)', text: 'var(--brand-dark)' },
  { bg: 'var(--muted)', text: 'var(--paper)' },
];

const layoutFor = (w) =>
  w >= 980
    ? { cols: 8, rows: 5, size: 56, pitch: 100, pad: 90 }
    : w >= 600
      ? { cols: 6, rows: 6, size: 56, pitch: 100, pad: 60 }
      : { cols: 4, rows: 7, size: 56, pitch: 76, pad: 30 };

function TileArt({ tile, big = false }) {
  const tone = TONES[tile.tone % TONES.length];
  if (tile.kind === 'initials') {
    return (
      <span className="f1-tile-art" style={{ background: tone.bg }}>
        <span className="f1-tile-initials" style={{ color: tone.text, fontSize: big ? 120 : 56 }}>
          {tile.initials}
        </span>
      </span>
    );
  }
  return (
    <span className="f1-tile-art" style={{ background: tone.bg }}>
      <img src={tile.src} alt={tile.alt} draggable="false" loading="lazy" decoding="async" />
    </span>
  );
}

export default function FacesGrid({ reviews, serviceNames }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const [avail, setAvail] = useState(0);
  const outer = useRef(null);
  const area = useRef(null);
  const dialog = useRef(null);
  const nodes = useRef([]);
  const captions = useRef([]);
  const pointer = useRef(null);
  const frame = useRef(0);
  const motion = useRef([]);
  const returnTo = useRef(null);

  const L = layoutFor(avail);
  const TILE = L.size * MAX_SCALE;
  const RADIUS = L.pitch * 2.2;
  const PUSH = L.pitch * 0.42;
  const GRID_W = L.cols * L.pitch - (L.pitch - L.size) + L.pad * 2;
  const GRID_H = L.rows * L.pitch - (L.pitch - L.size) + L.pad * 2;
  const fit = avail ? Math.min(1, avail / GRID_W) : 1;

  const faces = useMemo(() => {
    const kinds = reviews.length ? ['art', 'person', 'initials'] : ['art', 'person'];
    const used = { art: 0, person: 0, initials: 0 };
    return Array.from({ length: L.cols * L.rows }, (_, i) => {
      const row = Math.floor(i / L.cols);
      const col = i % L.cols;
      const tone = (col * 2 + row * 3) % TONES.length;
      const kind = kinds[(col + row) % kinds.length];
      const n = used[kind]++;
      let tile;
      if (kind === 'initials') {
        const review = reviews[n % reviews.length];
        tile = {
          kind,
          tone,
          initials: initials(review.authorName),
          alt: `Chữ viết tắt ${initials(review.authorName)}`,
          caption: { title: review.authorName, sub: serviceNames.get(review.serviceId) ?? '' },
        };
      } else {
        const photo = (kind === 'person' ? FACE_PORTRAITS : FACE_OBJECTS)[
          n % (kind === 'person' ? FACE_PORTRAITS.length : FACE_OBJECTS.length)
        ];
        tile = {
          kind,
          tone,
          src: photo.src,
          alt: photo.alt,
          caption: { title: photo.title, sub: AI_NOTE },
        };
      }
      return {
        tile,
        cx: L.pad + col * L.pitch + L.size / 2,
        cy: L.pad + row * L.pitch + L.size / 2,
      };
    });
  }, [L.cols, L.rows, L.pad, L.pitch, L.size, reviews, serviceNames]);

  const tick = () => {
    const m = pointer.current;
    let moving = false;
    faces.forEach((face, i) => {
      const element = nodes.current[i];
      if (!element) return;
      const s = (motion.current[i] ??= { t: 0, x: 0, y: 0 });
      let tt = 0;
      let tx = 0;
      let ty = 0;
      if (m) {
        const dx = face.cx - m.x;
        const dy = face.cy - m.y;
        const d = Math.hypot(dx, dy);
        const k = Math.max(0, 1 - d / RADIUS);
        tt = k * k * (3 - 2 * k);
        if (d > 0.5) {
          const push = PUSH * Math.sin(Math.PI * Math.min(d / RADIUS, 1));
          tx = (dx / d) * push;
          ty = (dy / d) * push;
        }
      }
      s.t += (tt - s.t) * 0.16;
      s.x += (tx - s.x) * 0.16;
      s.y += (ty - s.y) * 0.16;
      if (Math.abs(tt - s.t) < 0.005) s.t = tt;
      if (Math.abs(tx - s.x) < 0.2) s.x = tx;
      if (Math.abs(ty - s.y) < 0.2) s.y = ty;
      if (s.t !== tt || s.x !== tx || s.y !== ty) moving = true;

      const scale = BASE * (1 + (MAX_SCALE - 1) * s.t);
      // Keep the tile's drawn box inside [0, GRID_W]: the smoothed offset s.x is left as it
      // is, only the drawn position is held back at the grid's edges.
      const half = (TILE * scale) / 2;
      const x = Math.min(GRID_W - half, Math.max(half, face.cx + s.x)) - face.cx;
      element.style.transform = `translate(${x.toFixed(1)}px, ${s.y.toFixed(1)}px) scale(${scale.toFixed(4)})`;
      // Initials are text: they stay fully opaque so they keep 4.5:1 at every scale.
      element.style.opacity = face.tile.kind === 'initials' ? '' : String(0.6 + 0.4 * s.t);
      element.style.filter =
        s.t > 0.995
          ? 'none'
          : `grayscale(${(1 - s.t).toFixed(3)}) sepia(${(0.3 * (1 - s.t)).toFixed(3)})`;
      element.style.zIndex = String(Math.round(s.t * 10));
      const caption = captions.current[i];
      if (caption) caption.style.opacity = String(Math.max(0, (s.t - 0.6) / 0.4));
    });
    frame.current = moving || pointer.current ? requestAnimationFrame(tick) : 0;
  };

  const start = () => {
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    const element = outer.current;
    const observer = new ResizeObserver(() => setAvail(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A new layout starts from rest.
  useEffect(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    motion.current = [];
    pointer.current = null;
    nodes.current.forEach((element) => {
      if (!element) return;
      element.style.transform = `scale(${BASE})`;
      element.style.opacity = '';
      element.style.filter = '';
      element.style.zIndex = '';
    });
    captions.current.forEach((caption) => caption && (caption.style.opacity = '0'));
  }, [faces]);

  useEffect(() => {
    const element = dialog.current;
    if (open !== null && element && !element.open) element.showModal();
  }, [open]);

  const aimAt = (x, y) => {
    if (reduced) return;
    pointer.current = { x, y };
    start();
  };

  // Mouse and pen only: a tap sends a compatibility mousemove, which would leave the tapped
  // tile grown after its dialog closes.
  const onPointerMove = (event) => {
    if (event.pointerType === 'touch') return;
    const rect = area.current.getBoundingClientRect();
    aimAt((event.clientX - rect.left) / fit, (event.clientY - rect.top) / fit);
  };

  const release = () => {
    pointer.current = null;
    start();
  };

  const moveFocus = (event, index) => {
    const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: L.cols, ArrowUp: -L.cols };
    let next;
    if (event.key in steps) next = index + steps[event.key];
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = faces.length - 1;
    else return;
    event.preventDefault();
    if (next < 0 || next >= faces.length) return;
    setFocusIndex(next);
    nodes.current[next]?.focus();
  };

  const openTile = (index) => {
    returnTo.current = nodes.current[index];
    setOpen(index);
  };

  const onDialogClose = () => {
    setOpen(null);
    returnTo.current?.focus();
  };

  const selected = open !== null ? faces[open]?.tile : null;
  const rovingIndex = Math.min(focusIndex, faces.length - 1);

  return (
    <section id="guong-mat" className="f1-faces" aria-labelledby="f1-faces-title">
      <div className="f1-wrap">
        <div className="f1-center-head">
          <Reveal>
            <p className="f1-eyebrow f1-eyebrow-light">Ảnh minh họa</p>
          </Reveal>
          <MaskHeading
            id="f1-faces-title"
            className="f1-display"
            lines={[
              'Những khung hình',
              <>
                <em>minh họa</em> phong cách GradStudio
              </>,
            ]}
          />
          <p className="f1-note f1-note-light">
            Chân dung và đồ vật trong lưới do AI tạo để minh họa phong cách chụp, không phải khách
            của studio. Ô chữ viết tắt là người đã gửi đánh giá ở mục Khách hàng nói gì, không kèm
            ảnh.
          </p>
        </div>

        <div ref={outer} className="f1-faces-outer" style={{ height: `${GRID_H * fit}px` }}>
          {avail > 0 && (
            <div
              ref={area}
              className={`f1-faces-area${reduced ? ' is-still' : ''}`}
              role="group"
              aria-label="Lưới ảnh minh họa. Dùng phím mũi tên để di chuyển, Enter để xem lớn."
              style={{
                width: `${GRID_W}px`,
                height: `${GRID_H}px`,
                transform: `translateX(-50%) scale(${fit})`,
              }}
              onPointerMove={onPointerMove}
              onPointerLeave={(event) => event.pointerType !== 'touch' && release()}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) release();
              }}
            >
              {faces.map((face, i) => (
                <button
                  key={`${L.cols}-${i}`}
                  ref={(element) => {
                    nodes.current[i] = element;
                  }}
                  type="button"
                  className={`f1-tile${face.tile.kind === 'initials' ? ' is-initials' : ''}`}
                  tabIndex={i === rovingIndex ? 0 : -1}
                  aria-label={`Xem lớn: ${face.tile.alt}. ${face.tile.caption.title}, ${face.tile.caption.sub}`}
                  style={{
                    left: `${face.cx - TILE / 2}px`,
                    top: `${face.cy - TILE / 2}px`,
                    width: `${TILE}px`,
                    height: `${TILE}px`,
                    transform: `scale(${BASE})`,
                  }}
                  onClick={() => openTile(i)}
                  onFocus={(event) => {
                    setFocusIndex(i);
                    if (event.currentTarget.matches(':focus-visible')) aimAt(face.cx, face.cy);
                  }}
                  onKeyDown={(event) => moveFocus(event, i)}
                >
                  <TileArt tile={face.tile} />
                  <span
                    ref={(element) => {
                      captions.current[i] = element;
                    }}
                    className="f1-tile-caption"
                    aria-hidden="true"
                  >
                    <span className="f1-tile-caption-title">{face.tile.caption.title}</span>
                    <span>{face.tile.caption.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <dialog
        ref={dialog}
        className="f1-dialog"
        aria-labelledby={selected ? 'f1-dialog-title' : undefined}
        onClose={onDialogClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {selected && (
          <figure className="f1-dialog-figure">
            <div className="f1-dialog-picture">
              <TileArt tile={selected} big />
            </div>
            <figcaption>
              <span>
                <span id="f1-dialog-title" className="f1-dialog-title">
                  {selected.caption.title}
                </span>
                <span className="f1-dialog-sub">{selected.caption.sub}</span>
              </span>
              <button
                type="button"
                className="f1-chip"
                autoFocus
                onClick={() => dialog.current.close()}
              >
                Đóng
              </button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}
