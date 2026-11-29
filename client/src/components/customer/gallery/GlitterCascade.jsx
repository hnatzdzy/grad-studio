import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion.js';

// A light fall of gold glitter (export: GlitterCascade), about 2.6 s, then it removes
// itself. Decoration only: hidden from screen readers, never catches a click, off under
// reduced motion. The receive view shows it only once the container says the server
// answered `Hoàn thành`, never on the click itself.
const COUNT = 42;
const TONES = ['is-gold', 'is-brand', 'is-gold', 'is-sand'];

// Fixed pseudo-random values, so rendering stays pure.
const rand = (i, salt) => {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const BITS = Array.from({ length: COUNT }, (_, i) => ({
  left: (i / COUNT) * 100 + rand(i, 1) * (100 / COUNT),
  size: 0.375 + rand(i, 2) * 0.5,
  delay: rand(i, 3) * 500,
  dur: 1700 + rand(i, 4) * 900,
  sway: (rand(i, 5) - 0.5) * 120,
  spin: (rand(i, 6) - 0.5) * 540,
  tone: TONES[i % TONES.length],
  star: i % 3 === 0,
}));

export default function GlitterCascade() {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (reduced || !box.current?.animate) return undefined;
    const anims = [...box.current.children].map((el, i) => {
      const b = BITS[i];
      return el.animate(
        [
          { transform: 'translate3d(0, -10vh, 0) rotate(0deg)', opacity: 0 },
          { opacity: 1, offset: 0.12 },
          {
            transform: `translate3d(${b.sway * 0.6}px, 45vh, 0) rotate(${b.spin * 0.5}deg)`,
            opacity: 1,
            offset: 0.55,
          },
          { transform: `translate3d(${b.sway}px, 105vh, 0) rotate(${b.spin}deg)`, opacity: 0 },
        ],
        {
          duration: b.dur,
          delay: b.delay,
          easing: 'cubic-bezier(0.3, 0.6, 0.6, 1)',
          fill: 'both',
        },
      );
    });
    Promise.all(anims.map((a) => a.finished))
      .then(() => setDone(true))
      .catch(() => undefined);
    return () => anims.forEach((a) => a.cancel());
  }, [reduced]);

  if (reduced || done) return null;
  return (
    <div ref={box} aria-hidden="true" className="cu-g-glitter">
      {BITS.map((b, i) => (
        <span
          key={i}
          className={`cu-g-bit ${b.tone}${b.star ? ' is-star' : ''}`}
          style={{ left: `${b.left}%`, width: `${b.size}rem`, height: `${b.size}rem` }}
        >
          {b.star ? (
            <svg viewBox="0 0 10 10" focusable="false">
              <path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4Z" />
            </svg>
          ) : (
            <span className="cu-g-diamond" />
          )}
        </span>
      ))}
    </div>
  );
}
