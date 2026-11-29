import { Link } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../AsyncView.jsx';
import { offersCustomerChat } from '../customer/customerAccess.js';
import MaskHeading from './MaskHeading.jsx';
import Reveal from './Reveal.jsx';
import { initials } from './format.js';

// Reviews of GET /api/catalogue as quote cards, then the dark call-to-action band
// (export: Testimonials). A review shows its author's name and initials, never a photo.
// The band's link goes to the customer chat (/chat, F3) for a visitor or a customer, as in
// the export; another signed-in role keeps the link to the packages.
export default function Testimonials({ state, serviceNames }) {
  const reviews = state.data?.reviews ?? [];
  const chat = offersCustomerChat(useAuth());
  return (
    <>
      <section id="danh-gia" className="f1-reviews" aria-labelledby="f1-reviews-title">
        <div className="f1-wrap">
          <div className="f1-center-head">
            <Reveal>
              <p className="f1-eyebrow">Khách hàng</p>
            </Reveal>
            <MaskHeading
              id="f1-reviews-title"
              className="f1-display"
              lines={[
                'Khách hàng nói gì',
                <>
                  về <em>GradStudio</em>
                </>,
              ]}
            />
          </div>
          <AsyncView
            status={state.status}
            error={state.error}
            onRetry={state.reload}
            isEmpty={reviews.length === 0}
            loadingMessage="Đang tải đánh giá…"
            emptyMessage="Chưa có đánh giá nào."
          >
            <ul className="f1-review-list">
              {reviews.map((review, i) => (
                <li key={review.reviewId}>
                  <Reveal delay={(i % 3) * 100} className="f1-fill">
                    <figure className="f1-review">
                      <blockquote>“{review.text}”</blockquote>
                      <figcaption>
                        <span
                          className={`f1-initials${i % 2 ? ' f1-initials-soft' : ''}`}
                          aria-hidden="true"
                        >
                          {initials(review.authorName)}
                        </span>
                        <span>
                          <span className="f1-review-name">{review.authorName}</span>
                          <span className="f1-review-service">
                            {serviceNames.get(review.serviceId)}
                          </span>
                        </span>
                      </figcaption>
                    </figure>
                  </Reveal>
                </li>
              ))}
            </ul>
          </AsyncView>
        </div>
      </section>

      <section className="f1-band" aria-labelledby="f1-band-title">
        <div className="f1-wrap">
          <MaskHeading
            id="f1-band-title"
            className="f1-display f1-display-band"
            lines={[
              <>
                Ngày ra trường chỉ có <em>một lần</em>
              </>,
            ]}
          />
          <Reveal delay={200}>
            <p className="f1-band-text">
              Chọn gói phù hợp để GradStudio tư vấn và xếp lịch đẹp cho mùa tốt nghiệp này.
            </p>
            <div className="f1-band-actions">
              {chat ? (
                <Link to="/chat" className="f1-button">
                  Chat với studio
                </Link>
              ) : (
                <Link to="/goi" className="f1-button">
                  Xem gói chụp
                </Link>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
