import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { getBookingReview, submitBookingReview } from '../../../api/bookingReviews.js';
import { useAuth } from '../../../auth/useAuth.js';
import AsyncView from '../../AsyncView.jsx';
import { keepDialogTabFocus } from '../../keepDialogTabFocus.js';
import { useBookingData } from './useBookingData.js';
import { day, when } from './BookingParts.jsx';
import './booking-review.css';

const descriptions = [
  'Chọn số sao',
  'Rất không hài lòng',
  'Chưa hài lòng',
  'Bình thường',
  'Hài lòng',
  'Rất hài lòng',
];

function Star({ filled = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9Z" />
    </svg>
  );
}

function ReviewDialog({ booking, authorName, initialRating = 0, onSubmit, onCancel }) {
  const dialog = useRef(null);
  const inFlight = useRef(false);
  const id = useId();
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState(null);
  const count = [...text.trim()].length;
  const fields = {
    ...(attempted && !rating ? { rating: 'Chọn số sao từ 1 đến 5.' } : {}),
    ...(attempted && (count < 1 || count > 1000)
      ? { text: 'Nhập nhận xét từ 1 đến 1000 ký tự.' }
      : {}),
    ...error?.fields,
  };
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current) return;
    setAttempted(true);
    setError(null);
    if (!rating || count < 1 || count > 1000) {
      dialog.current.querySelector(!rating ? 'input[type="radio"]' : 'textarea').focus();
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      await onSubmit({ rating, text: text.trim() });
    } catch (failure) {
      setError(failure);
      inFlight.current = false;
      setBusy(false);
    }
  }

  const first = booking.items
    ?.map((item) => item.start)
    .filter(Boolean)
    .sort()[0];
  return (
    <dialog
      ref={dialog}
      className="booking-review-dialog"
      aria-labelledby={`${id}-title`}
      onKeyDown={keepDialogTabFocus}
      onCancel={(event) => {
        event.preventDefault();
        if (!inFlight.current) onCancel();
      }}
    >
      <div className="booking-review-dialog-head">
        <h2 id={`${id}-title`}>Đánh giá buổi chụp</h2>
        <button
          type="button"
          className="booking-review-close"
          aria-label="Đóng đánh giá"
          disabled={busy}
          onClick={onCancel}
        >
          ×
        </button>
      </div>
      <div className="booking-review-booking">
        <div>
          <strong>{booking.code}</strong>
          <p>{booking.shootType}</p>
        </div>
        <p>{day(first)}</p>
      </div>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        <fieldset
          className="booking-review-rating"
          aria-invalid={fields.rating ? true : undefined}
          disabled={busy}
          aria-describedby={`${id}-rating-description${fields.rating ? ` ${id}-rating-error` : ''}`}
        >
          <legend>Bạn hài lòng với buổi chụp thế nào?</legend>
          <div className="booking-review-stars">
            {[1, 2, 3, 4, 5].map((value) => (
              <label className="booking-review-star" key={value}>
                <input
                  type="radio"
                  name={`${id}-rating`}
                  value={value}
                  checked={rating === value}
                  aria-label={`${value} sao`}
                  onChange={() => {
                    setRating(value);
                    setError(null);
                  }}
                />
                <span>
                  <Star filled={value <= rating} />
                </span>
              </label>
            ))}
          </div>
          {fields.rating && (
            <p id={`${id}-rating-error`} className="booking-review-error">
              {fields.rating}
            </p>
          )}
          <p id={`${id}-rating-description`} className="booking-review-muted">
            {descriptions[rating]}
          </p>
        </fieldset>
        <div className="booking-review-field">
          <label htmlFor={`${id}-text`}>Nhận xét của bạn</label>
          <textarea
            id={`${id}-text`}
            rows="4"
            value={text}
            disabled={busy}
            required
            aria-invalid={Boolean(fields.text)}
            aria-describedby={`${id}-limit${fields.text ? ` ${id}-text-error` : ''}`}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
          />
          {fields.text && (
            <p id={`${id}-text-error`} className="booking-review-error">
              {fields.text}
            </p>
          )}
          <p
            id={`${id}-limit`}
            className={count > 1000 ? 'booking-review-error' : 'booking-review-muted'}
          >
            {count}/1000 ký tự
          </p>
        </div>
        <p className="booking-review-muted">Đánh giá sẽ hiển thị công khai với tên {authorName}.</p>
        {error && (
          <p className="booking-review-error" role="alert">
            {error.message}
          </p>
        )}
        <div className="booking-review-actions">
          <button
            type="button"
            className="cu-button cu-button-outline"
            disabled={busy}
            onClick={onCancel}
          >
            Hủy
          </button>
          <button type="submit" className="cu-button" disabled={busy}>
            {busy ? 'Đang gửi…' : 'Gửi đánh giá'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function BookingReview({ booking }) {
  const { user } = useAuth();
  const load = useCallback(() => getBookingReview(booking.code), [booking.code]);
  const state = useBookingData(load);
  const key = `${user?.id}:${booking.code}`;
  const [saved, setSaved] = useState(null);
  const [open, setOpen] = useState(false);
  const [initialRating, setInitialRating] = useState(0);
  const heading = useRef(null);
  const button = useRef(null);
  const focusSaved = useRef(false);
  const restoreTrigger = useRef(false);
  const data = saved?.key === key ? { canReview: false, review: saved.review } : state.data;
  const review = data?.review;
  useEffect(() => {
    if (focusSaved.current && review) {
      focusSaved.current = false;
      heading.current?.focus();
    } else if (!open && restoreTrigger.current) {
      restoreTrigger.current = false;
      button.current?.focus();
    }
  }, [review, open]);

  const close = () => {
    restoreTrigger.current = true;
    setOpen(false);
  };
  function beginReview(event, rating = 0) {
    button.current = event.currentTarget;
    setInitialRating(rating);
    setOpen(true);
  }
  async function submit(body) {
    let result;
    try {
      result = await submitBookingReview(booking.code, body);
    } catch (error) {
      if (error.code !== 'REVIEW_EXISTS') throw error;
      // Another tab or a lost response may have committed the original review. Read it; never
      // retry POST or substitute the current draft for the server's persisted answer.
      result = await getBookingReview(booking.code);
      if (!result.review) throw error;
    }
    focusSaved.current = true;
    setSaved({ key, review: result.review });
    setOpen(false);
  }

  return (
    <section className="f7-card booking-review-card" aria-labelledby="booking-review-heading">
      <h2 id="booking-review-heading" ref={heading} tabIndex="-1">
        Trải nghiệm của bạn
      </h2>
      <AsyncView
        {...state}
        status={data ? 'ready' : state.status}
        onRetry={state.reload}
        loadingMessage="Đang tải đánh giá…"
      >
        {review ? (
          <div className="booking-review-saved">
            <p className="booking-review-muted" role="status">
              Đánh giá đã được lưu.
            </p>
            <div
              className="booking-review-score"
              role="img"
              aria-label={`${review.rating} trên 5 sao`}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <Star key={value} filled={value <= review.rating} />
              ))}
            </div>
            <p className="booking-review-text">{review.text}</p>
            <p>
              <strong>{review.authorName}</strong>
            </p>
            <p className="booking-review-muted">Đã gửi {when(review.createdAt)}</p>
          </div>
        ) : (
          <div className="booking-review-empty">
            <p className="booking-review-muted">
              {data?.canReview
                ? 'Chia sẻ cảm nhận về buổi chụp tại GradStudio.'
                : 'Bạn có thể đánh giá sau khi booking Hoàn thành.'}
            </p>
            {data?.canReview && (
              <>
                <div
                  className="booking-review-score"
                  role="group"
                  aria-label="Chọn số sao để viết đánh giá"
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="booking-review-star-trigger"
                      aria-label={`Đánh giá ${value} sao`}
                      title={`${value} sao`}
                      onClick={(event) => beginReview(event, value)}
                    >
                      <Star />
                    </button>
                  ))}
                </div>
                <button type="button" className="cu-button cu-button-outline" onClick={beginReview}>
                  Viết đánh giá
                </button>
              </>
            )}
          </div>
        )}
      </AsyncView>
      {open && (
        <ReviewDialog
          key={key}
          booking={booking}
          authorName={user.name}
          initialRating={initialRating}
          onSubmit={submit}
          onCancel={close}
        />
      )}
    </section>
  );
}
