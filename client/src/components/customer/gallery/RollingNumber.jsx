import { useEffect, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion.js';

// A number that rolls like a mechanical counter (export: RollingNumber): each digit is a
// column 0–9 that slides to its value; other characters stand still. Screen readers read
// the real value; the rolling part is hidden from them. Under reduced motion: plain text.
const DIGITS = '0123456789';

export default function RollingNumber({ value, className = '' }) {
  const text = String(value);
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  if (reduced) return <span className={className}>{text}</span>;

  const chars = [...text];
  return (
    <span className={`cu-g-roll ${className}`}>
      <span className="cu-visually-hidden">{text}</span>
      {chars.map((ch, i) => {
        // Keyed from the right, so 9 → 10 keeps the units column.
        const key = chars.length - i;
        const digit = DIGITS.indexOf(ch);
        if (digit < 0) {
          return (
            <span key={`c${key}`} aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span key={`d${key}`} aria-hidden="true" className="cu-g-roll-digit">
            <span className="cu-g-roll-ghost">{ch}</span>
            <span
              className="cu-g-roll-column"
              style={{
                transform: `translateY(${-(ready ? digit : 0) * 1.2}em)`,
                transitionDelay: `${(chars.length - 1 - i) * 45}ms`,
              }}
            >
              {[...DIGITS].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
