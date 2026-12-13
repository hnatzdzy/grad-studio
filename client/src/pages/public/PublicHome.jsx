import { useMemo } from 'react';
import { Link } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import { useCatalogue } from '../../components/public/useCatalogue.js';
import ChatSection from '../../components/catalogue/ChatSection.jsx';
import FacesGrid from '../../components/catalogue/FacesGrid.jsx';
import Gallery from '../../components/catalogue/Gallery.jsx';
import HomeHero from '../../components/catalogue/HomeHero.jsx';
import MaskHeading from '../../components/catalogue/MaskHeading.jsx';
import Process from '../../components/catalogue/Process.jsx';
import Reveal from '../../components/catalogue/Reveal.jsx';
import ServiceCard from '../../components/catalogue/ServiceCard.jsx';
import Testimonials from '../../components/catalogue/Testimonials.jsx';
import YearbookGravity from '../../components/catalogue/YearbookGravity.jsx';
import { useServiceReviews } from '../../components/catalogue/usePublicReviews.js';
import { AI_NOTE } from '../../components/catalogue/format.js';
import '../../components/catalogue/catalogue.css';

const NO_REVIEWS = [];

// K1, step G1: the home page of the full prototype. One GET /api/catalogue (loaded once by
// PublicLayout, read through useCatalogue) feeds the services. Booking reviews have independent
// filtered reads, shared by the testimonials and reviewer-initial tiles. The rest is decoration.
// Catalogue and review loading, error (with Thử lại) and empty states stay inside the
// sections that need their respective data.
export default function PublicHome() {
  const state = useCatalogue();
  const services = state.data?.services ?? [];
  const packages = state.data?.packages ?? [];
  const publicReviews = useServiceReviews(services);
  const reviewState = state.status === 'ready' ? publicReviews : state;
  const reviews =
    reviewState.status === 'ready' ? (reviewState.data?.reviews ?? NO_REVIEWS) : NO_REVIEWS;
  const serviceNames = useMemo(
    () => new Map((state.data?.services ?? []).map((s) => [s.serviceId, s.name])),
    [state.data],
  );

  return (
    <div className="f1">
      <HomeHero />

      <section id="dich-vu" className="f1-services" aria-labelledby="f1-services-title">
        <div className="f1-wrap">
          <Reveal className="f1-split-head">
            <div>
              <p className="f1-eyebrow">Dịch vụ</p>
              <MaskHeading
                id="f1-services-title"
                className="f1-display"
                lines={[
                  <>
                    Chọn buổi chụp <em>của bạn</em>
                  </>,
                ]}
              />
            </div>
            <p className="f1-side-text">
              Mỗi buổi chụp bắt đầu bằng một cuộc trò chuyện, để studio hiểu bạn muốn kể câu chuyện
              nào.
            </p>
          </Reveal>

          <AsyncView
            status={state.status}
            error={state.error}
            onRetry={state.reload}
            isEmpty={services.length === 0}
            loadingView={
              <div className="f1-service-grid" role="status" aria-label="Đang tải dịch vụ">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="f1-skeleton f1-skeleton-service" aria-hidden="true" />
                ))}
              </div>
            }
            emptyMessage="Studio chưa mở dịch vụ nào."
          >
            <ul className="f1-service-grid">
              {services.map((service, i) => (
                <li key={service.serviceId}>
                  <Reveal delay={i * 100} className="f1-fill">
                    <ServiceCard
                      service={service}
                      number={i + 1}
                      delay={i * 100}
                      firstPackage={packages.find((p) => p.serviceId === service.serviceId)}
                    />
                  </Reveal>
                </li>
              ))}
            </ul>
            <p className="f1-note f1-center">
              {AI_NOTE}, không phải ảnh khách thật. Giá tham khảo, giá chốt được ghi trên booking
              sau khi tư vấn.
            </p>
          </AsyncView>
          <div className="f1-center f1-more">
            <Link to="/goi" className="f1-button f1-button-outline">
              Xem tất cả gói và giá <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <ChatSection />
      <Gallery />
      <Process />
      <YearbookGravity />
      <FacesGrid reviews={reviews} serviceNames={serviceNames} />
      <Testimonials state={reviewState} serviceNames={serviceNames} />
    </div>
  );
}
