import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../hooks/useReducedMotion.js';
import PreviewFrame from './PreviewFrame.jsx';
import { photoNumber } from './galleryModel.js';

// The one-photo view (export: SwipeStack): a fanned stack of the shown photos, the top
// one large. Drag it past the threshold, press Ảnh sau or the right arrow to send it off;
// Ảnh trước or the left arrow brings the previous one back. Esc and Về lưới go back to the
// grid.
//
// Choosing: the top card is a second <label> of the checkbox under the stack, so a click
// or tap on the photo toggles that same checkbox, exactly once, through the browser's own
// label activation; a disabled checkbox (saving, locked, no photoLimit) ignores it. The
// checkbox stays the keyboard control: it is visually hidden inside the pill under the
// stack (the export's button, "Chọn ảnh" filled, "Bỏ chọn" outline once chosen), keeps
// the name "Chọn ảnh 004" and its checked state, and the pill shows its focus. A gesture that moved more than TAP_SLOP at any
// point, was cancelled, lost its capture or had a second finger is not a tap: the click
// the browser sends after it is cancelled, so the label never toggles. The cards behind
// are decoration only (aria-hidden, no handlers).
const SWIPE_THRESHOLD = 80;
const TAP_SLOP = 6;
const CLICK_AFTER_GESTURE_MS = 600;
const FAN = 4;
const LEAVE_MS = 260;

const fan = (k) =>
  `translate(${k * 1.375}rem, ${-k * 0.5}rem) rotate(${k * 5}deg) scale(${1 - k * 0.05})`;

// Where the stack is, as the photo on top plus its last place. When that photo leaves the
// list (unticked under the Đã chọn filter), the photo that took its place is on top.
function locate(list, at) {
  const found = list.findIndex((p) => p.photoId === at.id);
  if (found >= 0) return { idx: found, found: true };
  return { idx: at.i < list.length ? at.i : 0, found: false };
}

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
  onBrokenPhoto,
  onRetryPhoto,
  onExit,
  autoFocus,
}) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(() => {
    const i = Math.max(
      0,
      previews.findIndex((p) => p.photoId === startId),
    );
    return { id: previews[i]?.photoId, i };
  });
  const [drag, setDrag] = useState(null);
  const [leaving, setLeaving] = useState(null);
  const [entering, setEntering] = useState(false);
  const gesture = useRef(null);
  const swallowClickUntil = useRef(0);
  const timer = useRef(0);
  const frame = useRef(0);
  const stage = useRef(null);
  const list = useRef(previews);

  useLayoutEffect(() => {
    list.current = previews;
  }, [previews]);

  const n = previews.length;
  const cur = locate(previews, at).idx;
  const visible = Array.from({ length: Math.min(FAN, n) }, (_, k) => previews[(cur + k) % n]);
  const top = visible[0];
  const topId = top.photoId;
  const number = photoNumber(index.get(topId) ?? 0);
  const on = chosen.has(topId);
  const fieldError = photoErrors.get(topId);
  const checkId = `cu-g-stack-check-${topId}`;
  const isLeaving = Boolean(leaving && leaving.id === topId);

  useEffect(() => {
    if (autoFocus) stage.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    // A second finger anywhere on the page turns the running gesture into a non-tap.
    const onAnyDown = (event) => {
      if (!event.isPrimary && gesture.current) gesture.current.multi = true;
    };
    window.addEventListener('pointerdown', onAnyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onAnyDown, true);
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  // Move by d from the photo on top now (read from the latest list, not a stale render).
  const go = (d) =>
    setAt((prev) => {
      const items = list.current;
      const len = items.length;
      if (!len) return prev;
      const target = (locate(items, prev).idx + d + len) % len;
      return { id: items[target].photoId, i: target };
    });

  // After the fly-off: the photo after the one that left. If it was unticked under the
  // Đã chọn filter meanwhile, the next one has already taken its place: stay there.
  const settleAfter = (leftId) =>
    setAt((prev) => {
      const items = list.current;
      const len = items.length;
      if (!len) return prev;
      const from = items.findIndex((p) => p.photoId === leftId);
      const target = from >= 0 ? (from + 1) % len : locate(items, prev).idx;
      return { id: items[target].photoId, i: target };
    });

  const flyOff = (d) => {
    if (leaving || n < 2) return;
    if (reduced) {
      go(1);
      return;
    }
    const len = Math.hypot(d.x, d.y) || 1;
    setLeaving({ id: topId, x: (d.x / len) * 600, y: (d.y / len) * 600 });
    timer.current = window.setTimeout(() => {
      setLeaving(null);
      settleAfter(topId);
    }, LEAVE_MS);
  };

  const next = () => flyOff({ x: 1, y: -0.2 });
  const prev = () => {
    if (leaving || n < 2) return;
    go(-1);
    if (reduced) return;
    setEntering(true);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => setEntering(false));
    });
  };

  // Event time stamps share one clock, so the click that follows a gesture is compared with
  // the gesture's own end.
  const notATap = (event) => {
    swallowClickUntil.current = event.timeStamp + CLICK_AFTER_GESTURE_MS;
  };

  const onPointerDown = (event) => {
    if (!event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    swallowClickUntil.current = 0;
    if (leaving) {
      // The card under the finger is flying off: no tap, no new drag.
      notATap(event);
      return;
    }
    gesture.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      multi: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a nicety for the drag; the gesture works without it.
    }
  };

  const onPointerMove = (event) => {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    const dx = event.clientX - g.x;
    const dy = event.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) > TAP_SLOP) g.moved = true;
    if (g.multi) setDrag(null);
    else if (g.moved && n > 1) setDrag({ x: dx, y: dy });
  };

  const onPointerUp = (event) => {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    gesture.current = null;
    setDrag(null);
    if (!g.moved && !g.multi) return; // A tap: the label's click toggles the checkbox.
    notATap(event);
    const d = { x: event.clientX - g.x, y: event.clientY - g.y };
    if (!g.multi && Math.hypot(d.x, d.y) > SWIPE_THRESHOLD) flyOff(d);
  };

  // pointercancel, or the capture lost before pointerup: neither a tap nor a swipe.
  const onPointerAbort = (event) => {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    gesture.current = null;
    setDrag(null);
    notATap(event);
  };

  const onCardClick = (event) => {
    if (leaving || event.timeStamp < swallowClickUntil.current) {
      event.preventDefault();
      swallowClickUntil.current = 0;
    }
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
            if (isTop && isLeaving) {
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
                <PreviewFrame
                  preview={preview}
                  image={images?.[id]}
                  onNeed={onNeedPhoto}
                  onBroken={onBrokenPhoto}
                />
                <span className="cu-g-number cu-g-number-lg" aria-hidden="true">
                  {photoNumber(index.get(id) ?? 0)}
                </span>
                <span className="cu-g-mark" aria-hidden="true" />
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
              <label
                key={id}
                htmlFor={checkId}
                className={`${cardClass} is-top`}
                style={style}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerAbort}
                onLostPointerCapture={onPointerAbort}
                onClick={onCardClick}
                onDragStart={(event) => event.preventDefault()}
              >
                {body}
              </label>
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
            className="cu-g-choose-input cu-visually-hidden"
            checked={on}
            disabled={disabled}
            aria-label={`Chọn ảnh ${number}`}
            aria-invalid={fieldError ? 'true' : undefined}
            aria-describedby={
              [fieldError ? errorId(topId) : null, describedBy].filter(Boolean).join(' ') ||
              undefined
            }
            onChange={(event) => onToggle(topId, event.target.checked)}
          />
          <span aria-hidden="true">{on ? 'Bỏ chọn' : 'Chọn ảnh'}</span>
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
      {fieldError && <p className="field-error">{fieldError}</p>}
      <p className="cu-g-stack-where" aria-live="polite">
        Ảnh {number} ({cur + 1}/{n})
      </p>
      <p className="cu-g-stack-hint">
        Kéo ảnh sang bên hoặc dùng phím mũi tên để xem ảnh tiếp.
        {disabled ? '' : ' Chạm vào ảnh để chọn.'}
      </p>
    </div>
  );
}
