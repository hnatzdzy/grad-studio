import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../../auth/roles.js';
import Logo from './Logo.jsx';

// The footer of the export (components/customer/Footer.tsx): logo and the studio line,
// then Dịch vụ, Tài khoản and Liên hệ, and the copyright row under a rule.
// - Dịch vụ: the service names of the GET /api/catalogue answer that PublicLayout already
//   holds (no request of its own).
// - Tài khoản: only links that exist. The export's "Lịch chụp của tôi" has no route yet,
//   so a signed-in user gets the home of their role; a signed-out user gets Đăng nhập.
// - The studio line and Liên hệ are the prototype's demo text (data/customer/gradstudio.ts,
//   STUDIO), not data from the API; the em dash of the tagline is a comma here.
const STUDIO = {
  name: 'GradStudio',
  tagline:
    'Studio ảnh kỷ yếu, tốt nghiệp và chân dung, kể lại ngày của bạn bằng ánh sáng dịu và sự tận tâm.',
  place: 'Studio GradStudio, TP. Hồ Chí Minh',
  phone: '0900 000 000',
  hours: 'Mở cửa 8:00–20:00 mỗi ngày',
};

function Services({ catalogue }) {
  if (catalogue.status === 'loading') {
    return <p className="pub-footer-text">Đang tải dịch vụ…</p>;
  }
  if (catalogue.status === 'error') {
    return <p className="pub-footer-text">Chưa tải được danh sách dịch vụ.</p>;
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
          <h2 className="pub-footer-heading">Dịch vụ</h2>
          <Services catalogue={catalogue} />
        </div>

        <div>
          <h2 className="pub-footer-heading">Tài khoản</h2>
          <ul className="pub-footer-links">
            {status === 'signedIn' && (
              <>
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
            <li>{STUDIO.hours}</li>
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
