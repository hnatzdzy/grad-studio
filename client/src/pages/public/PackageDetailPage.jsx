import { useCallback } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { getPackage } from '../../api/catalogue.js';
import { useApi } from '../../api/useApi.js';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../../components/AsyncView.jsx';
import { offersCustomerChat } from '../../components/customer/customerAccess.js';
import { AI_NOTE, formatDuration, formatPrice } from '../../components/catalogue/format.js';
import { CROPS } from '../../components/catalogue/homeAssets.js';
import PublicBookingReviews from '../../components/catalogue/PublicBookingReviews.jsx';
import '../../components/catalogue/catalogue.css';

// K3: one package of GET /api/catalogue/packages/{packageId}. Every value on the page is
// the API's; nothing is computed or filled in. A per-person price says so, the edited
// photos are those of the whole booking, extras carry no price. Changing the packageId
// shows the loading state at once (useApi), never the previous package.
// F3: the price card offers Gửi yêu cầu đặt lịch (/yeu-cau?packageId=…, which keeps the
// package through sign-in) and Chat với studio (/chat, which does not carry the package)
// to a visitor or a customer; another signed-in role sees neither.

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

// The links back to /goi ask ScrollManager to return to the list where it was left (the
// /goi entry this page was opened from) or, opened directly, to this package's card.
// They stay ordinary links to /goi: never history.back(), which could leave the app.
const backToList = (packageId) => ({ returnTo: { anchor: `goi-${packageId}` } });

// The list K2 showed when this package was opened: the service chip it handed over in the link
// state (PackagesPage), rebuilt as /goi?dich-vu=<id>. Only a string of the serviceId form of
// docs/api/catalogue.md is taken, never a URL; anything else, or a page opened directly, goes back
// to /goi. Whether that service exists is left to K2, which shows every package for an unknown one.
const SERVICE_ID = /^svc-[a-z0-9-]+$/;
function useListPath() {
  const service = useLocation().state?.listService;
  return typeof service === 'string' && SERVICE_ID.test(service)
    ? { pathname: '/goi', search: '?' + new URLSearchParams({ 'dich-vu': service }) }
    : '/goi';
}

function BackLink({ packageId }) {
  return (
    <Link to={useListPath()} state={backToList(packageId)} className="f1-back">
      <span aria-hidden="true">←</span> Tất cả gói
    </Link>
  );
}

function Section({ id, title, children }) {
  return (
    <section className="f1-detail-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

// The big price may wrap only after a thousands dot or the slash (350.<wbr>000đ/<wbr>người).
// With the browser text at 200 % at 360 px it is wider than the card; without these points
// it overflowed the page, and a break anywhere would split a group of digits. The text is
// unchanged and stays on one line while it fits.
function breakablePrice(text) {
  return text.split(/(?<=[./])/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));
}

function PriceCard({ pkg }) {
  const perPerson = pkg.pricing === 'perPerson';
  const chat = offersCustomerChat(useAuth());
  const listPath = useListPath();
  return (
    <aside className="f1-price-card" aria-labelledby="gia-goi">
      <h2 id="gia-goi" className="f1-label">
        Giá gói
      </h2>
      <p className="f1-price-big">{breakablePrice(formatPrice(pkg.price, pkg.pricing))}</p>
      <p className="f1-muted">
        {perPerson
          ? `Giá cho một người. Một booking từ ${pkg.headcountLimits.min} đến ${pkg.headcountLimits.max} người.`
          : 'Giá cho cả buổi chụp.'}
      </p>
      <dl className="f1-facts">
        <div>
          <dt>Loại buổi chụp</dt>
          <dd>{pkg.shootType}</dd>
        </div>
        <div>
          <dt>Thời lượng</dt>
          <dd>{formatDuration(pkg.durationMinutes)}</dd>
        </div>
        <div>
          <dt>Ảnh chỉnh</dt>
          <dd>{pkg.editedPhotos} ảnh cho cả booking</dd>
        </div>
      </dl>
      <p className="f1-note f1-price-note">
        Giá tham khảo, giá chốt được ghi trên booking sau khi tư vấn. Dịch vụ thêm không tính thêm
        tiền.
      </p>
      <div className="f1-price-actions">
        {chat && (
          <>
            <Link
              to={'/yeu-cau?packageId=' + encodeURIComponent(pkg.packageId)}
              className="f1-button f1-button-block"
            >
              Gửi yêu cầu đặt lịch
            </Link>
            <Link to="/chat" className="f1-button f1-button-outline f1-button-block">
              Chat với studio
            </Link>
          </>
        )}
        <Link
          to={listPath}
          state={backToList(pkg.packageId)}
          className="f1-button f1-button-outline f1-button-block"
        >
          Xem các gói khác
        </Link>
      </div>
    </aside>
  );
}

function Skeleton() {
  return (
    <div className="f1-detail-skeleton" role="status" aria-label="Đang tải chi tiết gói">
      <div className="f1-skeleton f1-skeleton-cover" aria-hidden="true" />
      <div className="f1-detail-grid">
        <div className="f1-skeleton f1-skeleton-text" aria-hidden="true" />
        <div className="f1-skeleton f1-skeleton-card" aria-hidden="true" />
      </div>
    </div>
  );
}

function Detail({ pkg }) {
  return (
    <>
      <figure className="f1-detail-cover">
        <img src={pkg.cover.url} alt={pkg.cover.alt} decoding="async" />
        <figcaption className="f1-note">{AI_NOTE}</figcaption>
      </figure>

      <div className="f1-detail-grid">
        <div className="f1-detail-head">
          <p className="f1-label">{pkg.serviceName}</p>
          <h1 className="f1-detail-title">{pkg.name}</h1>
          <p className="f1-muted f1-detail-lead">{pkg.description}</p>
        </div>

        <div className="f1-detail-aside">
          <PriceCard pkg={pkg} />
        </div>

        <div className="f1-detail-main">
          <Section id="goi-gom" title="Gói gồm những gì">
            {/* The price card already lists the duration and the edited photos, and the
                highlights say them in words; the two plain lines stand in only when a package
                has no highlight. */}
            <ul className="f1-checks">
              {(pkg.highlights.length
                ? pkg.highlights
                : [
                    'Thời lượng: ' + formatDuration(pkg.durationMinutes),
                    'Ảnh chỉnh: ' + pkg.editedPhotos + ' ảnh cho cả booking',
                  ]
              ).map((highlight) => (
                <li key={highlight}>
                  <Check />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="anh-mau" title="Ảnh mẫu">
            {pkg.samples.length ? (
              <>
                <ul className="f1-samples">
                  {pkg.samples.map((sample, i) => (
                    <li key={sample.url + i}>
                      <img
                        src={sample.url}
                        alt={sample.alt}
                        style={CROPS[i % CROPS.length]}
                        loading="lazy"
                        decoding="async"
                      />
                    </li>
                  ))}
                </ul>
                <p className="f1-note">{AI_NOTE}, không phải ảnh khách thật.</p>
              </>
            ) : (
              <p className="f1-dashed">Gói này chưa có ảnh mẫu.</p>
            )}
          </Section>

          <Section id="dich-vu-them" title="Dịch vụ thêm phù hợp">
            {pkg.extras.length ? (
              <>
                <ul className="f1-extra-list f1-extra-list-two">
                  {pkg.extras.map((extra) => (
                    <li key={extra.name}>
                      <p className="f1-extra-name">{extra.name}</p>
                      <p className="f1-muted">{extra.description}</p>
                    </li>
                  ))}
                </ul>
                <p className="f1-note">Không tính thêm tiền vào giá gói.</p>
              </>
            ) : (
              <p className="f1-dashed">Gói này chưa có dịch vụ thêm.</p>
            )}
          </Section>

          <Section id="danh-gia" title="Khách đã chụp nói gì">
            <PublicBookingReviews serviceId={pkg.serviceId} serviceName={pkg.serviceName} />
          </Section>
        </div>
      </div>
    </>
  );
}

export default function PackageDetailPage() {
  const { packageId } = useParams();
  const load = useCallback(() => getPackage(packageId), [packageId]);
  const state = useApi(load);
  const notFound = state.status === 'error' && state.error?.status === 404;
  const listPath = useListPath();

  return (
    <div className="f1 f1-page">
      <BackLink packageId={packageId} />
      {notFound ? (
        <div className="f1-not-found">
          <h1 className="f1-page-title">Không tìm thấy gói</h1>
          <p className="f1-muted">Gói bạn tìm có thể đã ngừng hoặc đường dẫn bị sai.</p>
          <Link to={listPath} state={backToList(packageId)} className="f1-button">
            Xem tất cả gói
          </Link>
        </div>
      ) : (
        <>
          {state.status !== 'ready' && <h1 className="f1-visually-hidden">Chi tiết gói chụp</h1>}
          <AsyncView
            status={state.status}
            error={state.error}
            onRetry={state.reload}
            loadingView={<Skeleton />}
          >
            {state.data && <Detail pkg={state.data.package} />}
          </AsyncView>
        </>
      )}
    </div>
  );
}
