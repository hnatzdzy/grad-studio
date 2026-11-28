import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import MaskHeading from './MaskHeading.jsx';
import Reveal from './Reveal.jsx';
import { CROPS, POLAROIDS } from './homeAssets.js';

// "Cả lớp, một khung hình" (export: YearbookGravity): 18 polaroids fall into a box, bounce
// (restitution 0.35), collide and pile up; drag one with the mouse, a finger or the
// keyboard, and the dragged card comes on top. The visible hint row and the Thả lại button
// were removed on 2026-11-28 (Hằng's review); the instructions stay for screen readers in a
// visually hidden note tied to every card.
//
// Card look (export: a 150 × 182 div, padding 10 10 42, cream, the same shadow, and the
// photo inside Illustration's overflow-hidden box): the photo sits in its own clipping
// box, so the crops' zoom (scale 1.08–1.25) stays inside the white frame, and the padding
// scales with the card, so every card at one width has the same size and frame. The DOM
// box (border-box) and the physics body are both cw × ch.
//
// matter-js (approved, 0.20.0) is imported only when the block comes near the screen.
// The simulation steps only while the block is visible, is rebuilt when the box changes
// width, and everything (engine, listeners, frame, observers, timers) is cleaned up on
// unmount, so a second mount (StrictMode, coming back to the page) never leaves two
// engines running.
//
// Dragging is done here, not with Matter.Mouse: Matter.Mouse cancels every touchmove on
// the box, so a phone could not scroll the page past it. Here:
// - mouse and pen: drag at once;
// - touch: a sideways swipe on a card drags it at once; holding a card still for 180 ms
//   picks it up, then it follows the finger in every direction; a vertical swipe that
//   starts at once scrolls the page as usual;
// - keyboard: each card is a button; Enter or Space picks it up, the arrow keys move it,
//   Enter, Space or Escape drops it.
// Reduced motion: no falling. The cards rest in rows; a card moves only while the visitor
// drags it, and settles on the pile when dropped.
const CARD_W = 150;
const CARD_H = 182;
const FRAME = 10;
const FRAME_BOTTOM = 42;
const HOLD_MS = 180;
const SLOP = 8;
const KEY_STEP = 30;

const rand = (seed) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const cardScale = (width) => Math.min(1, Math.max(0.6, width / 640));

export default function YearbookGravity() {
  const reduced = useReducedMotion();
  const section = useRef(null);
  const box = useRef(null);
  const cards = useRef([]);
  const status = useRef(null);
  const api = useRef(null);
  const [matter, setMatter] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [size, setSize] = useState(0);

  // Load matter-js once the block is within 400 px of the screen.
  useEffect(() => {
    let alive = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        import('matter-js').then(
          (module) => alive && setMatter(module.default ?? module),
          () => alive && setLoadError(true),
        );
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(section.current);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, []);

  // Width of the box; a change of more than 50 px rebuilds the world (as in the export).
  useEffect(() => {
    const element = box.current;
    let timer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const width = element.clientWidth;
        setSize((current) => (current === 0 || Math.abs(width - current) > 50 ? width : current));
      }, 150);
    });
    observer.observe(element);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const host = box.current;
    if (!matter || !size || !host) return undefined;
    const { Engine, Bodies, Body, Composite, Constraint } = matter;
    const W = host.clientWidth;
    const H = host.clientHeight;
    const scale = cardScale(W);
    const cw = CARD_W * scale;
    const ch = CARD_H * scale;
    const elements = cards.current;

    const engine = Engine.create({ gravity: { x: 0, y: 1.1 } });
    const wall = { isStatic: true, friction: 0.6 };
    const walls = [
      Bodies.rectangle(W / 2, H + 30, W + 400, 60, wall),
      Bodies.rectangle(-30, H / 2 - 1500, 60, H + 3000, wall),
      Bodies.rectangle(W + 30, H / 2 - 1500, 60, H + 3000, wall),
    ];

    // Rows for reduced motion (the export's layout), scaled to the card size.
    const perRow = Math.max(2, Math.min(6, Math.floor((W - 40) / (cw * 0.75))));
    const restAt = (i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const span = Math.max(0, W - 40 - cw);
      return {
        x: 20 + cw / 2 + (perRow > 1 ? (col * span) / (perRow - 1) : 0) + (rand(i + 40) - 0.5) * 20,
        y: H - ch / 2 - 16 - row * ch * 0.38 + (rand(i + 80) - 0.5) * 12,
        angle: (rand(i + 3) - 0.5) * 0.7,
      };
    };

    const bodies = POLAROIDS.map((_, i) => {
      const tilt = (rand(i + 1) - 0.5) * 0.5;
      const start = reduced
        ? restAt(i)
        : {
            x: cw / 2 + 20 + rand(i + 9) * (W - cw - 40),
            y: -ch - i * 90 * scale,
            angle: tilt * 2,
          };
      const body = Bodies.rectangle(start.x, start.y, cw, ch, {
        angle: start.angle,
        restitution: 0.35,
        friction: 0.6,
        frictionAir: 0.012,
        density: 0.002,
        chamfer: { radius: 3 },
      });
      // Made static after creation, so it keeps its mass when a drag wakes it up.
      if (reduced) Body.setStatic(body, true);
      return body;
    });
    Composite.add(engine.world, [...walls, ...bodies]);

    let z = 1;
    let drag = null;
    let frame = 0;
    let visible = false;
    let last = 0;

    const paint = () => {
      bodies.forEach((body, i) => {
        const element = elements[i];
        if (!element) return;
        element.style.transform = `translate3d(${(body.position.x - cw / 2).toFixed(1)}px, ${(
          body.position.y -
          ch / 2
        ).toFixed(1)}px, 0) rotate(${body.angle.toFixed(4)}rad)`;
        element.style.opacity = '1';
      });
    };

    const loop = (now) => {
      const dt = Math.min(now - last, 32);
      last = now;
      const steps = Math.max(1, Math.ceil(dt / 16));
      for (let n = 0; n < steps; n++) Engine.update(engine, dt / steps);
      paint();
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const run = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) run();
      },
      { threshold: 0.1 },
    );
    observer.observe(host);
    paint();

    const announce = (text) => {
      if (status.current) status.current.textContent = text;
    };

    const toBox = (clientX, clientY) => {
      const rect = host.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const pick = (index, point) => {
      if (drag) drop();
      const body = bodies[index];
      if (body.isStatic) Body.setStatic(body, false);
      const dx = point.x - body.position.x;
      const dy = point.y - body.position.y;
      const cos = Math.cos(-body.angle);
      const sin = Math.sin(-body.angle);
      const constraint = Constraint.create({
        pointA: { x: point.x, y: point.y },
        bodyB: body,
        pointB: { x: dx * cos - dy * sin, y: dx * sin + dy * cos },
        stiffness: 0.2,
        length: 0,
      });
      Composite.add(engine.world, constraint);
      drag = { index, constraint };
      const element = elements[index];
      element.style.zIndex = String(++z);
      element.dataset.lifted = '';
      visible = true;
      run();
    };

    const moveTo = (point) => {
      if (!drag) return;
      drag.constraint.pointA.x = Math.max(0, Math.min(W, point.x));
      drag.constraint.pointA.y = Math.max(-ch, Math.min(H, point.y));
    };

    function drop() {
      if (!drag) return;
      Composite.remove(engine.world, drag.constraint);
      delete elements[drag.index]?.dataset.lifted;
      drag = null;
    }

    // Touch: decide between scrolling the page and dragging a card.
    let pending = null;
    const touchCard = (event) => event.target.closest?.('[data-card]');
    const findTouch = (event, id) => [...event.changedTouches].find((t) => t.identifier === id);

    const onTouchStart = (event) => {
      const card = touchCard(event);
      if (!card || drag || pending) return;
      const touch = event.changedTouches[0];
      const index = Number(card.dataset.card);
      pending = { index, id: touch.identifier, x: touch.clientX, y: touch.clientY };
      pending.timer = window.setTimeout(() => {
        if (!pending) return;
        const { index: i, x, y } = pending;
        pending = null;
        pick(i, toBox(x, y));
      }, HOLD_MS);
    };
    const onTouchMove = (event) => {
      if (drag && drag.touch !== undefined) {
        const touch = findTouch(event, drag.touch);
        if (!touch) return;
        event.preventDefault();
        moveTo(toBox(touch.clientX, touch.clientY));
        return;
      }
      if (drag && !drag.key && drag.pointer === undefined) {
        // Picked up by the hold timer: follow this finger from now on.
        const touch = event.changedTouches[0];
        drag.touch = touch.identifier;
        event.preventDefault();
        moveTo(toBox(touch.clientX, touch.clientY));
        return;
      }
      if (!pending) return;
      const touch = findTouch(event, pending.id);
      if (!touch) return;
      const dx = touch.clientX - pending.x;
      const dy = touch.clientY - pending.y;
      if (Math.hypot(dx, dy) < SLOP) return;
      window.clearTimeout(pending.timer);
      const { index, id } = pending;
      pending = null;
      if (Math.abs(dx) > Math.abs(dy)) {
        event.preventDefault();
        pick(index, toBox(touch.clientX - dx, touch.clientY - dy));
        drag.touch = id;
        moveTo(toBox(touch.clientX, touch.clientY));
      }
      // A vertical swipe: the page scrolls, nothing is picked up.
    };
    const onTouchEnd = () => {
      if (pending) window.clearTimeout(pending.timer);
      pending = null;
      if (drag && !drag.key && drag.pointer === undefined) drop();
    };
    host.addEventListener('touchstart', onTouchStart, { passive: true });
    host.addEventListener('touchmove', onTouchMove, { passive: false });
    host.addEventListener('touchend', onTouchEnd);
    host.addEventListener('touchcancel', onTouchEnd);

    // Mouse and pen.
    const onPointerDown = (event) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      const card = event.target.closest?.('[data-card]');
      if (!card) return;
      event.preventDefault();
      card.setPointerCapture(event.pointerId);
      pick(Number(card.dataset.card), toBox(event.clientX, event.clientY));
      drag.pointer = event.pointerId;
    };
    const onPointerMove = (event) => {
      if (drag?.pointer === event.pointerId) moveTo(toBox(event.clientX, event.clientY));
    };
    const onPointerUp = (event) => {
      if (drag?.pointer === event.pointerId) drop();
    };
    host.addEventListener('pointerdown', onPointerDown);
    host.addEventListener('pointermove', onPointerMove);
    host.addEventListener('pointerup', onPointerUp);
    host.addEventListener('pointercancel', onPointerUp);
    const noMenu = (event) => event.target.closest?.('[data-card]') && event.preventDefault();
    host.addEventListener('contextmenu', noMenu);

    // Keyboard, through the card buttons.
    api.current = {
      toggle(index) {
        if (drag?.index === index && drag.key) {
          drop();
          announce(`Đã thả ảnh ${index + 1}.`);
          return;
        }
        const body = bodies[index];
        pick(index, { x: body.position.x, y: body.position.y - 40 * scale });
        drag.key = true;
        announce(
          `Đã nhấc ảnh ${index + 1}. Dùng phím mũi tên để di chuyển, Enter, Space hoặc Escape để thả.`,
        );
      },
      nudge(index, dx, dy) {
        if (drag?.index !== index || !drag.key) return false;
        moveTo({ x: drag.constraint.pointA.x + dx, y: drag.constraint.pointA.y + dy });
        return true;
      },
      release(index) {
        if (drag?.index !== index || !drag.key) return false;
        drop();
        announce(`Đã thả ảnh ${index + 1}.`);
        return true;
      },
    };

    return () => {
      api.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      if (pending) window.clearTimeout(pending.timer);
      host.removeEventListener('touchstart', onTouchStart);
      host.removeEventListener('touchmove', onTouchMove);
      host.removeEventListener('touchend', onTouchEnd);
      host.removeEventListener('touchcancel', onTouchEnd);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerup', onPointerUp);
      host.removeEventListener('pointercancel', onPointerUp);
      host.removeEventListener('contextmenu', noMenu);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      elements.forEach((element) => {
        if (!element) return;
        element.style.opacity = '0';
        element.style.zIndex = '0';
        delete element.dataset.lifted;
      });
    };
  }, [matter, size, reduced]);

  const onCardKey = (event, index) => {
    const moves = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      api.current?.toggle(index);
    } else if (event.key in moves) {
      if (api.current?.nudge(index, ...moves[event.key])) event.preventDefault();
    } else if (event.key === 'Escape') {
      if (api.current?.release(index)) event.preventDefault();
    }
  };

  const scale = cardScale(size || 640);

  return (
    <section ref={section} className="f1-yearbook" aria-labelledby="f1-yearbook-title">
      <div className="f1-yearbook-text">
        <Reveal>
          <p className="f1-eyebrow">Kỷ yếu lớp</p>
        </Reveal>
        <MaskHeading
          id="f1-yearbook-title"
          className="f1-display"
          lines={['Cả lớp,', <em key="em">một khung hình</em>]}
        />
        <Reveal delay={200}>
          <p className="f1-lead">
            Một người đại diện đặt lịch cho cả lớp. Studio lo trang phục, makeup và lịch chụp cho cả
            nhóm.
          </p>
          <div className="f1-actions">
            <Link to="/goi" className="f1-button">
              Xem các gói chụp
            </Link>
          </div>
          {loadError && (
            <p className="f1-note" role="status">
              Không tải được hiệu ứng ảnh rơi. Các ảnh vẫn xếp sẵn bên dưới.
            </p>
          )}
        </Reveal>
      </div>

      <div ref={box} className={`f1-yearbook-box${matter ? ' is-live' : ''}`}>
        {POLAROIDS.map((photo, i) => (
          <button
            key={`${photo.key}-${i}`}
            ref={(element) => {
              cards.current[i] = element;
            }}
            type="button"
            data-card={i}
            className="f1-polaroid"
            style={{
              width: `${CARD_W * scale}px`,
              height: `${CARD_H * scale}px`,
              padding: `${FRAME * scale}px ${FRAME * scale}px ${FRAME_BOTTOM * scale}px`,
            }}
            aria-describedby="f1-yearbook-hint"
            onKeyDown={(event) => onCardKey(event, i)}
            onBlur={() => api.current?.release(i)}
          >
            <span className="f1-polaroid-photo">
              <img
                src={photo.src}
                alt={`Ảnh polaroid ${i + 1}: ${photo.alt}`}
                style={CROPS[i % CROPS.length]}
                draggable="false"
                loading="lazy"
                decoding="async"
              />
            </span>
          </button>
        ))}
        <p className="f1-visually-hidden" id="f1-yearbook-hint">
          Kéo thả ảnh bằng chuột. Trên điện thoại: giữ một ảnh rồi kéo, hoặc vuốt ngang. Bàn phím:
          Enter hoặc Space để nhấc, mũi tên để di chuyển, Enter, Space hoặc Escape để thả.
        </p>
        <p ref={status} className="f1-visually-hidden" role="status" aria-live="polite" />
      </div>
    </section>
  );
}
