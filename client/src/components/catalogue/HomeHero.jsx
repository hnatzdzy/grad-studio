import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import FocusReveal from './FocusReveal.jsx';
import { HERO_SLIDES } from './homeAssets.js';

// The home hero (export: ServicesPage hero, HeroSlideshow, SlideDots).
// Five photos cross-fade every 6 s with a slow zoom; the dots show the progress.
// Dot focus temporarily holds the slide. The playback button works even while focused.
// Under reduced motion the slides start paused, without zoom or parallax; the dots and
// the play button still work.
const SLIDE_MS = 6000;

const VALUES = [
  'Tư vấn trực tiếp trên web',
  'Không lo trùng lịch',
  'Chọn ảnh ngay trong tài khoản',
];

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="m2.5 6.2 2.3 2.3 4.7-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function HomeHero() {
  const reduced = useReducedMotion();
  const layer = useRef(null);
  const startedAt = useRef(0);
  const [slide, setSlide] = useState({ active: 0, previous: null });
  const [playing, setPlaying] = useState(() => !reduced);
  const [holding, setHolding] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const running = playing && !holding;

  // Parallax: the photo layer moves at 0.3 × the scroll.
  useEffect(() => {
    if (reduced) return undefined;
    const element = layer.current;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, window.innerHeight);
        element.style.transform = `translate3d(0, ${(y * 0.3).toFixed(1)}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      element.style.transform = '';
    };
  }, [reduced]);

  const show = (next) => {
    setSlide((current) =>
      current.active === next ? current : { active: next, previous: current.active },
    );
    setElapsed(0);
  };

  useEffect(() => {
    if (!running) return undefined;
    startedAt.current = performance.now();
    const timer = window.setTimeout(() => {
      setSlide((current) => ({
        active: (current.active + 1) % HERO_SLIDES.length,
        previous: current.active,
      }));
      setElapsed(0);
    }, SLIDE_MS - elapsed);
    return () => window.clearTimeout(timer);
  }, [running, slide.active, elapsed]);

  // Freezes the elapsed time of the current slide, so play continues where it stopped.
  const freeze = () => {
    if (running) setElapsed((e) => Math.min(SLIDE_MS, e + performance.now() - startedAt.current));
  };

  const togglePlay = () => {
    freeze();
    setPlaying((p) => !p);
  };

  return (
    <section className="f1-hero" aria-labelledby="f1-hero-title">
      <div ref={layer} className="f1-hero-layer">
        {HERO_SLIDES.map((photo, i) => {
          const on = i === slide.active;
          const state = on ? ' is-on' : i === slide.previous ? ' is-prev' : '';
          return (
            <div
              key={photo.key}
              className={`f1-hero-slide${state}${running ? '' : ' is-paused'}`}
              aria-hidden={!on}
            >
              <img src={photo.src} alt={on ? photo.alt : ''} width="1280" height="714" />
            </div>
          );
        })}
      </div>
      <div className="f1-hero-shade" aria-hidden="true" />

      <div className="f1-hero-content">
        <div className="f1-hero-text">
          <p className="f1-eyebrow f1-eyebrow-light">Studio ảnh tốt nghiệp &amp; chân dung</p>
          <FocusReveal
            as="h1"
            id="f1-hero-title"
            delay={200}
            className="f1-hero-title"
            lines={['Lưu lại ngày', <em key="em">ra trường</em>, 'theo cách của bạn']}
          />
          {/* The export's sentence, em dash included: Hằng chose this wording on 2026-11-28. */}
          <p className="f1-hero-lead">
            Kỷ yếu lớp, tốt nghiệp, chân dung CV — tư vấn ngay trên web, chốt lịch rõ ràng, chọn ảnh
            trong tài khoản của bạn.
          </p>
          <div className="f1-actions">
            <Link to={{ pathname: '/', hash: '#dich-vu' }} className="f1-button">
              Xem gói chụp
            </Link>
            <Link to="/goi" className="f1-button f1-button-light">
              Tất cả gói và giá
            </Link>
          </div>
          <ul className="f1-hero-values">
            {VALUES.map((value) => (
              <li key={value}>
                <Check />
                {value}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="f1-hero-scroll" aria-hidden="true">
        Cuộn xuống
        <span className="f1-hero-scroll-track">
          <span className="f1-hero-scroll-line" />
        </span>
      </div>

      <div className="f1-hero-dots" role="group" aria-label="Ảnh nền">
        <button
          type="button"
          className="f1-hero-play"
          aria-label={playing ? 'Dừng trình chiếu ảnh' : 'Tiếp tục trình chiếu ảnh'}
          onClick={togglePlay}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d={playing ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 2l12 8-12 8z'} />
          </svg>
        </button>
        <div
          className="f1-hero-dot-list"
          onFocus={() => {
            if (!holding) {
              freeze();
              setHolding(true);
            }
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setHolding(false);
          }}
        >
          {HERO_SLIDES.map((photo, i) => (
            <button
              key={photo.key}
              type="button"
              data-dot=""
              className="f1-hero-dot"
              aria-label={`Ảnh ${i + 1}`}
              aria-current={i === slide.active ? 'true' : undefined}
              onClick={() => show(i)}
            >
              <span className="f1-hero-dot-track">
                {i === slide.active && (
                  <span
                    key={`${slide.active}-${elapsed}`}
                    className={`f1-hero-dot-fill${running ? '' : ' is-paused'}`}
                    style={{ animationDelay: `-${elapsed}ms` }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
