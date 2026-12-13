import AsyncView from '../AsyncView.jsx';
import { initials } from './format.js';
import { usePublicReviews } from './usePublicReviews.js';
import './public-reviews.css';

const date = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function ReviewRating({ rating }) {
  return (
    <span className="public-review-rating" role="img" aria-label={`${rating} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <svg
          key={value}
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill={value <= rating ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9Z" />
        </svg>
      ))}
    </span>
  );
}

export function ReviewAuthor({ review, serviceName, alternate = false }) {
  return (
    <div className="f1-detail-review-by public-review-author">
      <span className={`f1-initials${alternate ? ' f1-initials-soft' : ''}`} aria-hidden="true">
        {initials(review.authorName)}
      </span>
      <span className="public-review-author-copy">
        <span className="f1-review-name">{review.authorName}</span>
        <span className="f1-review-service">{serviceName}</span>
        <span className="public-review-date">
          Đã gửi <time dateTime={review.createdAt}>{date.format(new Date(review.createdAt))}</time>
        </span>
      </span>
    </div>
  );
}

// A service read is independent of package/catalogue loading and never substitutes seed quotes.
// Package detail deliberately shows reviews of the package's service, not package-only reviews.
export default function PublicBookingReviews({ serviceId, serviceName }) {
  const state = usePublicReviews(serviceId);
  const reviews = state.data?.reviews ?? [];
  return (
    <div className="public-booking-reviews">
      <p className="f1-muted public-review-context">
        Đánh giá của khách đã chụp dịch vụ {serviceName}.
      </p>
      <AsyncView
        {...state}
        onRetry={state.reload}
        isEmpty={reviews.length === 0}
        loadingMessage="Đang tải đánh giá…"
        emptyMessage="Chưa có đánh giá cho dịch vụ này."
      >
        <ul className="f1-detail-reviews">
          {reviews.map((review, i) => (
            <li key={review.reviewId}>
              <ReviewRating rating={review.rating} />
              <blockquote className="public-review-text">“{review.text}”</blockquote>
              <ReviewAuthor review={review} serviceName={serviceName} alternate={i % 2 === 1} />
            </li>
          ))}
        </ul>
      </AsyncView>
    </div>
  );
}
