import { useCallback } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME } from '../auth/roles.js';
import { getCatalogue } from '../api/catalogue.js';
import { useApi } from '../api/useApi.js';
import { openingHoursLines } from './public/openingHours.js';
import { STUDIO } from './public/studio.js';
import './public/public.css';

// The footer of the Admin, staff and Superadmin screens: the public footer's look (its classes),
// but only the studio line and Liên hệ; their own links are in the header. The opening hours are
// the ones the Superadmin saved (openingHours of GET /api/catalogue), as in the public footer.
function Hours() {
  const load = useCallback(() => getCatalogue(), []);
  const state = useApi(load);
  if (state.status === 'loading') return <li role="status">Đang tải giờ mở cửa…</li>;
  if (state.status === 'error') {
    return (
      <li className="pub-footer-error">
        <span>Chưa tải được giờ mở cửa.</span>{' '}
        <button type="button" className="pub-footer-link pub-footer-retry" onClick={state.reload}>
          Thử lại
        </button>
      </li>
    );
  }
  return openingHoursLines(state.data?.openingHours).map((line) => <li key={line}>{line}</li>);
}

export default function StudioFooter() {
  const { status, user } = useAuth();
  const home = status === 'signedIn' ? ROLE_HOME[user.role] : '/';
  return (
    <footer className="pub-footer studio-footer">
      <div className="pub-footer-grid studio-footer-grid">
        <div>
          <Link className="pub-logo" to={home}>
            Grad<span className="pub-logo-italic">Studio</span>
          </Link>
          <p className="pub-footer-tagline">{STUDIO.tagline}</p>
        </div>
        <div>
          <h2 className="pub-footer-heading">Liên hệ</h2>
          <ul className="pub-footer-list">
            <li>{STUDIO.place}</li>
            <li>{STUDIO.phone}</li>
            <Hours />
          </ul>
        </div>
      </div>
      <div className="pub-footer-bottom">
        <p>
          © {new Date().getFullYear()} {STUDIO.name}
        </p>
      </div>
    </footer>
  );
}
