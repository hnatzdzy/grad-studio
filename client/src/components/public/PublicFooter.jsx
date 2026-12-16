import { useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../../auth/roles.js';
import Logo from './Logo.jsx';
import { openingHoursLines } from './openingHours.js';

// The footer of the export (components/customer/Footer.tsx): logo and the studio line,
// then Dịch vụ, Tài khoản and Liên hệ, and the copyright row under a rule.
// - Dịch vụ: the service names of the GET /api/catalogue answer that PublicLayout already
//   holds (no request of its own). When that request failed, Thử lại reloads it: on K1
//   and K2 it is the same state as the page's own Thử lại; on K3 it is the only way to
//   retry the catalogue, since K3's Thử lại reloads the package only.
// - Tài khoản: a signed-in user gets their role home. Customers also get chat and the
//   real F7 reminder list; a signed-out user gets Đăng nhập.
// - The studio line and Liên hệ are the prototype's demo text (data/customer/gradstudio.ts,
//   STUDIO), not data from the API; the em dash of the tagline is a comma here. The opening
//   hours are the ones the Superadmin saved (openingHours of GET /api/catalogue), not demo text.
const STUDIO = {
  name: 'GradStudio',
  tagline:
    'Studio ảnh kỷ yếu, tốt nghiệp và chân dung, kể lại ngày của bạn bằng ánh sáng dịu và sự tận tâm.',
  place: 'Studio GradStudio, TP. Hồ Chí Minh',
  phone: '0900 000 000',
};

function Services({ catalogue, onRetry }) {
  if (catalogue.status === 'loading') {
    return (
      <p className="pub-footer-text" role="status">
        Đang tải dịch vụ…
      </p>
    );
  }
  if (catalogue.status === 'error') {
    // Reloads only GET /api/catalogue (the state PublicLayout shares with K1 and K2), never
    // the page or K3's package. While it is out the status is 'loading', so the button is
    // gone and cannot send a second request.
    return (
      <div className="pub-footer-error">
        <p className="pub-footer-text">Chưa tải được danh sách dịch vụ.</p>
        <button type="button" className="pub-footer-link pub-footer-retry" onClick={onRetry}>
          Thử lại
        </button>
      </div>
    );
  }
  const services = catalogue.data?.services ?? [];
  if (!services.length) return <p className="pub-footer-text">Studio chưa mở dịch vụ nào.</p>;
  return (
    <ul className="pub-footer-list">
      {services.map((service) => (
        <li key={service.serviceId}>{service.name}</li>
      ))}
    </ul>
  );
}

export default function PublicFooter({ catalogue }) {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const loginTo =
    pathname === '/' ? '/dang-nhap' : `/dang-nhap?next=${encodeURIComponent(pathname + search)}`;

  // The Thử lại button disappears while the catalogue reloads: focus waits on the column
  // heading instead of falling back to the top of the page.
  const servicesHeading = useRef(null);
  const retryCatalogue = () => {
    servicesHeading.current?.focus();
    catalogue.reload();
  };

  function handleSignOut() {
    signOut();
    navigate('/dang-nhap');
  }

  return (
    <footer className="pub-footer">
      <div className="pub-footer-grid">
        <div>
          <Logo />
          <p className="pub-footer-tagline">{STUDIO.tagline}</p>
        </div>

        <div>
          <h2 ref={servicesHeading} className="pub-footer-heading" tabIndex={-1}>
            Dịch vụ
          </h2>
          <Services catalogue={catalogue} onRetry={retryCatalogue} />
        </div>

        <div>
          <h2 className="pub-footer-heading">Tài khoản</h2>
          <ul className="pub-footer-links">
            {status === 'signedIn' && (
              <>
                {user.role === 'customer' && (
                  <li>
                    <Link to="/chat" className="pub-footer-link">
                      Tin nhắn
                    </Link>
                  </li>
                )}
                {user.role === 'customer' && (
                  <li>
                    <Link to="/thong-bao" className="pub-footer-link">
                      Thông báo nhắc lịch
                    </Link>
                  </li>
                )}
                <li>
                  <Link to={ROLE_HOME[user.role]} className="pub-footer-link">
                    {ROLE_HOME_LABEL[user.role]}
                  </Link>
                </li>
                <li>
                  <button type="button" className="pub-footer-link" onClick={handleSignOut}>
                    Đăng xuất
                  </button>
                </li>
              </>
            )}
            {status !== 'signedIn' && (
              <li>
                <Link to={loginTo} className="pub-footer-link">
                  Đăng nhập
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="pub-footer-heading">Liên hệ</h2>
          <ul className="pub-footer-list">
            <li>{STUDIO.place}</li>
            <li>{STUDIO.phone}</li>
            {openingHoursLines(catalogue.data?.openingHours).map((line) => (
              <li key={line}>{line}</li>
            ))}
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
