import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion.js';
import PreviewFrame from './PreviewFrame.jsx';
import { photoNumber } from './galleryModel.js';

// The one-photo view (export: SwipeStack): a fanned stack of the shown photos, the top
// one large. Drag it past the threshold, press Ảnh sau or the right arrow to send it off;
// Ảnh trước or the left arrow brings the previous one back. Choosing is the real checkbox
// under the stack, not a tap on the photo. Esc and Về lưới go back to the grid.
const SWIPE_THRESHOLD = 80;
const FAN = 4;
const LEAVE_MS = 260;

const fan = (k) =>
  `translate(${k * 1.375}rem, ${-k * 0.5}rem) rotate(${k * 5}deg) scale(${1 - k * 0.05})`;

export default function PhotoStack({
  previews,
  index,
  startId,
  chosen,
  disabled,
  describedBy,
  photoErrors,
  errorId,
  images,
  onToggle,
  onNeedPhoto,
  onRetryPhoto,
  onExit,
  autoFocus,
}) {
  const reduced = useReducedMotion();
  const [pos, setPos] = useState(() =>
    Math.max(
      0,
      previews.findIndex((p) => p.photoId === startId),
    ),
  );
  const [drag, setDrag] = useState(null);
  const [leaving, setLeaving] = useState(null);
  const [entering, setEntering] = useState(false);
  const start = useRef(null);
  const timer = useRef(0);
  const frame = useRef(0);
  const stage = useRef(null);

  const n = previews.length;
  const cur = Math.min(pos, n - 1);
  const visible = Array.from({ length: Math.min(FAN, n) }, (_, k) => previews[(cur + k) % n]);
  const top = visible[0];
  const topId = top.photoId;
  const number = photoNumber(index.get(topId) ?? 0);
  const on = chosen.has(topId);
  const fieldError = photoErrors.get(topId);
  const checkId = `cu-g-stack-check-${topId}`;

  useEffect(() => {
    if (autoFocus) stage.current?.focus();
  }, [autoFocus]);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const go = (d) => setPos((p) => (Math.min(p, n - 1) + d + n) % n);

  const flyOff = (d) => {
    if (leaving || n < 2) return;
    if (reduced) {
      go(1);
      return;
    }
    const len = Math.hypot(d.x, d.y) || 1;
    setLeaving({ x: (d.x / len) * 600, y: (d.y / len) * 600 });
    timer.current = window.setTimeout(() => {
      setLeaving(null);
      go(1);
    }, LEAVE_MS);
  };

  const next = () => flyOff({ x: 1, y: -0.2 });
  const prev = () => {
    if (leaving || n < 2) return;
    go(-1);
    if (reduced) return;
    setEntering(true);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => setEntering(false));
    });
  };

  const end = () => {
    const d = drag;
    start.current = null;
    setDrag(null);
    if (d && Math.hypot(d.x, d.y) > SWIPE_THRESHOLD) flyOff(d);
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') next();
    else if (event.key === 'ArrowLeft') prev();
    else if (event.key === 'Escape') onExit(topId);
    else return;
    event.preventDefault();
  };

  return (
    <div className="cu-g-stack" onKeyDown={onKeyDown}>
      <div className="cu-g-stack-bar">
        <button
          type="button"
          className="cu-back cu-back-always cu-g-stack-back"
          onClick={() => onExit(topId)}
        >
          <span aria-hidden="true">←</span> Về lưới
        </button>
      </div>
      <div
        ref={stage}
        className="cu-g-stage"
        tabIndex={-1}
        role="group"
        aria-roledescription="xem từng ảnh"
        aria-label={`Ảnh ${number}, ${cur + 1} trên ${n}`}
      >
        {visible
          .map((preview, k) => {
            const isTop = k === 0;
            const id = preview.photoId;
            const style = { transform: fan(k), zIndex: FAN - k, opacity: 1 };
            if (isTop && leaving) {
              style.transform = `translate(${leaving.x}px, ${leaving.y}px) rotate(${leaving.x / 12}deg)`;
              style.opacity = 0;
              style.transition = `transform ${LEAVE_MS}ms ease-in, opacity ${LEAVE_MS}ms ease-in`;
            } else if (isTop && entering) {
              style.transform = 'translate(-26rem, -4rem) rotate(-28deg)';
              style.opacity = 0;
              style.transition = 'none';
            } else if (isTop && drag) {
              style.transform = `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 15}deg) scale(1.04)`;
              style.transition = 'none';
            }
            const cardClass = `cu-g-card${chosen.has(id) ? ' is-on' : ''}${
              isTop && fieldError ? ' is-invalid' : ''
            }`;
            const body = (
              <>
                <PreviewFrame preview={preview} image={images?.[id]} onNeed={onNeedPhoto} />
                <span className="cu-g-number cu-g-number-lg">
                  {photoNumber(index.get(id) ?? 0)}
                </span>
                <span className="cu-g-mark" />
              </>
            );
            if (!isTop) {
              return (
                <div key={id} aria-hidden="true" className={cardClass} style={style}>
                  {body}
                </div>
              );
            }
            return (
              <div
                key={id}
                className={`${cardClass} is-top`}
                style={style}
                onPointerDown={(event) => {
                  if (leaving || n < 2) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  start.current = { x: event.clientX, y: event.clientY };
                  setDrag({ x: 0, y: 0 });
                }}
                onPointerMove={(event) => {
                  if (!start.current) return;
                  setDrag({
                    x: event.clientX - start.current.x,
                    y: event.clientY - start.current.y,
                  });
                }}
                onPointerUp={end}
                onPointerCancel={end}
                onDragStart={(event) => event.preventDefault()}
              >
                {body}
              </div>
            );
          })
          .reverse()}
      </div>

      {images?.[topId]?.status === 'error' && onRetryPhoto && (
        <p className="cu-g-stack-error">
          <span>Không tải được ảnh {number}.</span>
          <button
            type="button"
            className="cu-button cu-button-outline"
            onClick={() => onRetryPhoto(topId)}
          >
            Thử lại ảnh {number}
          </button>
        </p>
      )}

      <div className="cu-g-stack-controls">
        <button
          type="button"
          className="cu-button cu-button-outline cu-g-arrow"
          onClick={prev}
          disabled={n < 2}
          aria-label="Ảnh trước"
        >
          <span aria-hidden="true">←</span>
        </button>
        <label className={`cu-g-choose${on ? ' is-on' : ''}`} htmlFor={checkId}>
          <input
            id={checkId}
            type="checkbox"
            className="cu-g-check"
            checked={on}
            disabled={disabled}
            aria-invalid={fieldError ? 'true' : undefined}
            aria-describedby={
              [fieldError ? errorId(topId) : null, describedBy].filter(Boolean).join(' ') ||
              undefined
            }
            onChange={(event) => onToggle(topId, event.target.checked)}
          />
          <span>Chọn ảnh {number}</span>
        </label>
        <button
          type="button"
          className="cu-button cu-button-outline cu-g-arrow"
          onClick={next}
          disabled={n < 2}
          aria-label="Ảnh sau"
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="cu-g-stack-where" aria-live="polite">
        Ảnh {number} ({cur + 1}/{n})
      </p>
      <p className="cu-g-stack-hint">
        Kéo ảnh sang bên hoặc dùng phím mũi tên để xem ảnh tiếp. Esc để về lưới.
      </p>
    </div>
  );
}
