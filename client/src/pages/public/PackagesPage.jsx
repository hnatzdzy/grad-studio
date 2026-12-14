import { Link } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import { useCatalogue } from '../../components/public/useCatalogue.js';
import { AI_NOTE, formatDuration, formatPrice } from '../../components/catalogue/format.js';
import PublicBookingReviews from '../../components/catalogue/PublicBookingReviews.jsx';
import '../../components/catalogue/catalogue.css';

// K2: the packages of GET /api/catalogue (loaded once by PublicLayout), grouped by service in the API's order, then the
// extras (no price: they never change a booking's total). Each card links to its K3.
// Each card has the id goi-<packageId>: K3's links back to the list scroll to it when the
// list position they came from is not known (see ScrollManager).

function PackageCard({ pkg, serviceName }) {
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
        <h3>{pkg.name}</h3>
        <p className="f1-package-service">{serviceName}</p>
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

export default function PackagesPage() {
  const state = useCatalogue();
  const services = state.data?.services ?? [];
  const packages = state.data?.packages ?? [];
  const extras = state.data?.extras ?? [];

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
        {services.map((service) => {
          const own = packages.filter((p) => p.serviceId === service.serviceId);
          if (!own.length) return null;
          return (
            <section
              key={service.serviceId}
              id={service.serviceId}
              className="f1-package-group"
              aria-labelledby={`nhom-${service.serviceId}`}
            >
              <h2 id={`nhom-${service.serviceId}`}>{service.name}</h2>
              <p className="f1-muted">{service.description}</p>
              <div className="f1-package-grid">
                {own.map((pkg) => (
                  <PackageCard key={pkg.packageId} pkg={pkg} serviceName={service.name} />
                ))}
              </div>
              <section
                className="f1-service-reviews"
                aria-labelledby={`danh-gia-${service.serviceId}`}
              >
                <h3 id={`danh-gia-${service.serviceId}`}>Đánh giá dịch vụ</h3>
                <PublicBookingReviews serviceId={service.serviceId} serviceName={service.name} />
              </section>
            </section>
          );
        })}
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
      </AsyncView>
    </div>
  );
}
