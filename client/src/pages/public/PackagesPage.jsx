import { Link, useSearchParams } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import { useCatalogue } from '../../components/public/useCatalogue.js';
import { AI_NOTE, formatDuration, formatPrice } from '../../components/catalogue/format.js';
import { ReviewAuthor, ReviewRating } from '../../components/catalogue/PublicBookingReviews.jsx';
import { useServiceReviews } from '../../components/catalogue/usePublicReviews.js';
import '../../components/catalogue/catalogue.css';
import '../../components/catalogue/public-reviews.css';

// K2: the packages of GET /api/catalogue (loaded once by PublicLayout) in one grid, in the API's
// order, filtered by service with ?dich-vu=<serviceId> (kept in the URL, so the way back from K3
// keeps the filter); then the extras (no price: they never change a booking's total) and one
// section with the reviews of every service (GET /api/reviews per service, as the home page).
// Each card has the id goi-<packageId>: K3's links back to the list scroll to it when the
// list position they came from is not known (see ScrollManager). A card opened under a service
// chip hands that service to K3 in the link state, so K3's links back rebuild ?dich-vu=.

function PackageCard({ pkg, serviceName, filter }) {
  return (
    <article id={`goi-${pkg.packageId}`} className="f1-package">
      <img
        className="f1-package-cover"
        src={pkg.cover.url}
        alt={pkg.cover.alt}
        loading="lazy"
        decoding="async"
      />
      <div className="f1-package-body">
        <p className="f1-package-tag">{serviceName}</p>
        <h3>{pkg.name}</h3>
        <p className="f1-package-price">{formatPrice(pkg.price, pkg.pricing)}</p>
        <dl className="f1-facts">
          <div>
            <dt>Thời lượng</dt>
            <dd>{formatDuration(pkg.durationMinutes)}</dd>
          </div>
          <div>
            <dt>Ảnh chỉnh</dt>
            <dd>{pkg.editedPhotos} ảnh cho cả booking</dd>
          </div>
          {pkg.headcountLimits && (
            <div>
              <dt>Số người</dt>
              <dd>
                Từ {pkg.headcountLimits.min} đến {pkg.headcountLimits.max} người
              </dd>
            </div>
          )}
        </dl>
        <Link
          to={`/goi/${pkg.packageId}`}
          state={filter ? { listService: filter } : undefined}
          className="f1-button f1-button-outline f1-button-block"
          aria-label={`Xem chi tiết ${pkg.name}`}
        >
          Xem chi tiết
        </Link>
      </div>
    </article>
  );
}

function Skeleton() {
  return (
    <div className="f1-package-grid f1-top" role="status" aria-label="Đang tải danh sách gói">
      {[0, 1, 2].map((i) => (
        <div key={i} className="f1-skeleton f1-skeleton-package" aria-hidden="true" />
      ))}
    </div>
  );
}

// One section for the reviews of every service, each labelled with its service; one empty
// sentence instead of one per service.
function AllReviews({ services }) {
  const state = useServiceReviews(services);
  const reviews = state.data?.reviews ?? [];
  const names = new Map(services.map((s) => [s.serviceId, s.name]));
  return (
    <section className="f1-all-reviews" aria-labelledby="khach-noi-gi">
      <h2 id="khach-noi-gi">Khách đã chụp nói gì</h2>
      <AsyncView
        {...state}
        onRetry={state.reload}
        isEmpty={reviews.length === 0}
        loadingMessage="Đang tải đánh giá…"
        emptyMessage="Chưa có đánh giá nào."
      >
        <ul className="f1-detail-reviews">
          {reviews.map((review, i) => (
            <li key={review.reviewId}>
              <ReviewRating rating={review.rating} />
              <blockquote className="public-review-text">“{review.text}”</blockquote>
              <ReviewAuthor
                review={review}
                serviceName={names.get(review.serviceId) ?? ''}
                alternate={i % 2 === 1}
              />
            </li>
          ))}
        </ul>
      </AsyncView>
    </section>
  );
}

export default function PackagesPage() {
  const state = useCatalogue();
  const [params, setParams] = useSearchParams();
  const services = state.data?.services ?? [];
  const packages = state.data?.packages ?? [];
  const extras = state.data?.extras ?? [];
  const names = new Map(services.map((s) => [s.serviceId, s.name]));
  const counts = (id) => packages.filter((p) => p.serviceId === id).length;
  // Only services that have a package get a chip; an unknown ?dich-vu= shows every package.
  const chips = services.filter((s) => counts(s.serviceId) > 0);
  const wanted = params.get('dich-vu');
  const filter = chips.some((s) => s.serviceId === wanted) ? wanted : '';
  const shown = filter ? packages.filter((p) => p.serviceId === filter) : packages;
  const choose = (id) =>
    setParams(id ? { 'dich-vu': id } : {}, { replace: true, preventScrollReset: true });

  return (
    <div className="f1 f1-page">
      <h1 className="f1-page-title">Gói chụp</h1>
      <p className="f1-page-lead">
        Xem giá, thời lượng và số ảnh chỉnh của từng gói. Studio tư vấn thêm khi bạn đặt lịch.
      </p>
      <AsyncView
        status={state.status}
        error={state.error}
        onRetry={state.reload}
        isEmpty={packages.length === 0}
        loadingView={<Skeleton />}
        emptyMessage={
          <span className="f1-empty">
            <span className="f1-empty-title">Studio chưa mở gói chụp nào</span>
            <span>Bạn quay lại sau nhé.</span>
            <Link to="/" className="f1-button">
              Về trang chủ
            </Link>
          </span>
        }
      >
        <div className="f1-filter-chips" role="group" aria-label="Lọc gói theo dịch vụ">
          <button type="button" aria-pressed={filter === ''} onClick={() => choose('')}>
            Tất cả <span>{packages.length}</span>
          </button>
          {chips.map((service) => (
            <button
              key={service.serviceId}
              type="button"
              aria-pressed={filter === service.serviceId}
              onClick={() => choose(service.serviceId)}
            >
              {service.name} <span>{counts(service.serviceId)}</span>
            </button>
          ))}
        </div>
        <p className="visually-hidden" role="status">
          {shown.length} gói
        </p>
        {/* The cards' h3 headings need a level above them now that they are one grid. */}
        <h2 className="visually-hidden">Danh sách gói</h2>
        <div className="f1-package-grid">
          {shown.map((pkg) => (
            <PackageCard
              key={pkg.packageId}
              pkg={pkg}
              serviceName={names.get(pkg.serviceId)}
              filter={filter}
            />
          ))}
        </div>
        <p className="f1-note">{AI_NOTE}, không phải ảnh khách thật.</p>

        {extras.length > 0 && (
          <section className="f1-extras" aria-labelledby="dich-vu-them">
            <h2 id="dich-vu-them">Dịch vụ thêm</h2>
            <p className="f1-extras-lead">
              Không tính thêm tiền vào giá gói. Bạn chọn khi tư vấn, studio ghi vào booking.
            </p>
            <ul className="f1-extra-list">
              {extras.map((extra) => (
                <li key={extra.name}>
                  <p className="f1-extra-name">{extra.name}</p>
                  <p className="f1-muted">{extra.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="f1-note f1-center">
          Giá tham khảo, giá chốt được ghi trên booking sau khi tư vấn.
        </p>

        <AllReviews services={services} />
      </AsyncView>
    </div>
  );
}
