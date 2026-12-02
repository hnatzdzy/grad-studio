import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import './auth.css';

// Decorative vector camera adapted from the team's Figma AuthScene, without its
// demo store, timers, Tailwind runtime or animation-based form behavior.
function Camera() {
  return (
    <>
      <svg viewBox="0 0 300 200" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="auth-camera-body" x2="0" y2="1">
            <stop offset="0" stopColor="var(--muted)" />
            <stop offset="1" stopColor="var(--ink)" />
          </linearGradient>
          <radialGradient id="auth-camera-glass" cx=".35" cy=".35" r=".8">
            <stop offset="0" stopColor="var(--paper)" />
            <stop offset=".35" stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--ink)" />
          </radialGradient>
        </defs>
        <g fill="var(--ink)">
          <rect x="112" y="20" width="22" height="28" rx="3" fill="var(--muted)" />
          <rect x="104" width="52" height="25" rx="5" stroke="var(--line)" />
          <rect x="151" y="3" width="8" height="19" rx="2" fill="var(--paper)" />
          <rect x="106" y="46" width="32" height="6" rx="1.5" />
          <path d="M84 82 98 52H146L160 82Z" fill="url(#auth-camera-body)" />
          <rect x="40" y="78" width="150" height="96" rx="14" fill="url(#auth-camera-body)" />
          <rect x="26" y="84" width="38" height="90" rx="15" />
          <path d="M58 80H176" stroke="var(--line)" strokeOpacity=".5" />
          <ellipse cx="52" cy="80" rx="11" ry="4" fill="var(--line)" />
          <rect x="160" y="70" width="18" height="10" rx="3" fill="var(--muted)" />
          <circle cx="182" cy="92" r="3" fill="var(--line)" />
          <rect x="188" y="96" width="14" height="62" rx="3" />
          <rect x="200" y="90" width="58" height="74" rx="6" fill="url(#auth-camera-body)" />
          {[212, 217, 222, 227, 232, 237, 242].map((x) => (
            <path key={x} d={`M${x} 98V156`} stroke="var(--ink)" strokeWidth="2" />
          ))}
          <path d="m256 86 30-10V178l-30-10Z" stroke="var(--line)" strokeOpacity=".4" />
          <ellipse cx="286" cy="127" rx="8" ry="50" fill="url(#auth-camera-glass)" />
        </g>
      </svg>
      <svg className="auth-tripod" viewBox="0 0 300 190" aria-hidden="true" focusable="false">
        <ellipse cx="116" cy="184" rx="96" ry="6" fill="var(--paper)" fillOpacity=".05" />
        <rect x="98" width="34" height="14" rx="3" fill="var(--ink)" stroke="var(--muted)" />
        <rect x="108" y="14" width="14" height="44" rx="2" fill="var(--muted)" />
        <path
          d="M115 54 48 184M115 54 116 186M115 54 184 184"
          stroke="var(--muted)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M82 120H150" stroke="var(--muted)" strokeWidth="2" />
      </svg>
    </>
  );
}

export function AuthIcon({ kind }) {
  const paths = {
    email: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
    password: (
      <>
        <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </>
    ),
    name: (
      <>
        <circle cx="12" cy="8.5" r="3.8" />
        <path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" />
      </>
    ),
    phone: (
      <>
        <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
        <path d="M10.5 18h3" />
      </>
    ),
    aperture: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3 9 10.5M21 12l-7.5-3M12 21l3-7.5M3 12l7.5 3M18.4 5.6l-4.2 6.6M5.6 18.4l4.2-6.6" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[kind]}
    </svg>
  );
}

export function AuthField({ id, label, icon, error, hint, password = false, ...input }) {
  const [visible, setVisible] = useState(false);
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrap">
        <AuthIcon kind={icon} />
        <input
          {...input}
          id={id}
          type={password ? (visible ? 'text' : 'password') : input.type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
        />
        {password && (
          <button
            className="auth-reveal"
            type="button"
            aria-controls={id}
            aria-pressed={visible}
            aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`}
            onClick={() => setVisible(!visible)}
          >
            {visible ? 'Ẩn' : 'Hiện'}
          </button>
        )}
      </div>
      {hint && (
        <p className="auth-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="auth-field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function AuthNotice({ error = false, children }) {
  return (
    <div
      className={`auth-notice${error ? ' auth-notice-error' : ''}`}
      role={error ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}

export default function AuthScene({ title, children }) {
  const sceneRef = useRef(null);
  const sourceRef = useRef(null);
  const cardRef = useRef(null);
  const beamRef = useRef(null);
  useLayoutEffect(() => {
    const scene = sceneRef.current;
    const source = sourceRef.current;
    const card = cardRef.current;
    const beam = beamRef.current;
    function measure() {
      const s = scene.getBoundingClientRect();
      const p = source.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      const x = p.left + p.width / 2 - s.left;
      const y = p.top + p.height / 2 - s.top;
      const angles = [
        [c.left, c.top],
        [c.right, c.top],
        [c.left, c.bottom],
        [c.right, c.bottom],
      ].map(([cx, cy]) => Math.atan2(cy - s.top - y, cx - s.left - x));
      const radius = Math.hypot(s.width, s.height) * 2;
      const a = Math.min(...angles) - 0.03;
      const b = Math.max(...angles) + 0.03;
      beam.style.clipPath = `polygon(${x}px ${y}px, ${x + radius * Math.cos(a)}px ${y + radius * Math.sin(a)}px, ${x + radius * Math.cos(b)}px ${y + radius * Math.sin(b)}px)`;
      beam.style.background = `radial-gradient(circle at ${x}px ${y}px, color-mix(in srgb, var(--paper) 75%, transparent), color-mix(in srgb, var(--line) 42%, transparent) 40%, color-mix(in srgb, var(--line) 24%, transparent) 80%, transparent)`;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    observer.observe(card);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return (
    <div className="auth-screen" ref={sceneRef}>
      <div className="auth-light" aria-hidden="true">
        <div className="auth-beam" ref={beamRef} />
      </div>
      <a className="auth-skip" href="#auth-main">
        Đến biểu mẫu
      </a>
      <header className="auth-header">
        <Link className="auth-logo" to="/" aria-label="GradStudio, trang chủ">
          Grad<span>Studio</span>
        </Link>
        <nav aria-label="Điều hướng xác thực">
          <Link className="auth-home" to="/">
            <span aria-hidden="true">←</span> Về trang chủ
          </Link>
        </nav>
      </header>
      <main className="auth-main" id="auth-main" tabIndex={-1}>
        <div className="auth-rig" aria-hidden="true">
          <div className="auth-camera">
            <span className="auth-light-source" ref={sourceRef} />
            <Camera />
          </div>
        </div>
        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-frame" ref={cardRef}>
            <span className="auth-brackets" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <div className="auth-glass">
              <h1 id="auth-title">{title}</h1>
              {children}
            </div>
          </div>
        </section>
      </main>
      <footer className="auth-footer">
        <span>GradStudio</span>
      </footer>
    </div>
  );
}
