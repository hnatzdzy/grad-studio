import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useInView } from '../../hooks/useInView.js';
import { formatPrice } from './format.js';

// One service of GET /api/catalogue (export: ServiceCard). The photo is unveiled from
// the bottom by clip-path; the card lifts and the photo zooms on hover. The link goes to
// the service's first package, whose ID comes from the same answer.
export default function ServiceCard({ service, number, firstPackage, delay = 0 }) {
  const { ref, inView: seen } = useInView(0.2);
  const [late, setLate] = useState(false);

  // As in the export: a card that never reports itself in view still unveils.
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  const shown = seen || late;
  // "350.000đ/người" has no break opportunity, and with enlarged browser text it is wider
  // than a 360 px card. <wbr> after the slash lets "người" go to the next line only when
  // it must; CSS alone could only break inside a word.
  const [amount, unit] = formatPrice(service.fromPrice.amount, service.fromPrice.pricing).split(
    '/',
  );
  return (
    <article ref={ref} className="f1-service">
      <div
        className={`f1-service-photo${shown ? ' is-in' : ''}`}
        style={{ '--f1-delay': `${delay + 150}ms` }}
      >
        <img src={service.cover.url} alt={service.cover.alt} width="451" height="560" />
      </div>
      <div className="f1-service-body">
        <div className="f1-service-number">
          <span>{String(number).padStart(2, '0')}</span>
          <span className="f1-rule" aria-hidden="true" />
        </div>
        <h3 className="f1-service-title">{service.name}</h3>
        <p className="f1-service-text">{service.description}</p>
        <p className="f1-service-price">
          Từ {amount}
          {unit && (
            <>
              /<wbr />
              {unit}
            </>
          )}
        </p>
        {firstPackage && (
          <div className="f1-service-foot">
            <Link to={`/goi/${firstPackage.packageId}`} className="f1-arrow-link">
              Xem {firstPackage.name}
              <span aria-hidden="true" className="f1-arrow">
                →
              </span>
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
