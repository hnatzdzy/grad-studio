import { Link, NavLink } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../auth/roles.js';
import UiIcon from './UiIcon.jsx';

const roleNames = {
  admin: 'Quản lý studio',
  customer: 'Khách hàng',
  staff: 'Nhân viên',
  superadmin: 'Quản trị hệ thống',
};
export default function StudioHeader({ onSignOut }) {
  const { status, user } = useAuth();
  const signedIn = status === 'signedIn';
  const links = signedIn
    ? [
        [ROLE_HOME[user.role], ROLE_HOME_LABEL[user.role]],
        ...(user.role === 'admin'
          ? [
              ['/admin/hoi-thoai', 'Hội thoại'],
              ['/admin/booking', 'Booking'],
            ]
          : []),
      ]
    : [
        ['/', 'Trang chủ'],
        ['/dang-nhap', 'Đăng nhập'],
      ];
  const navigation = links.map(([to, label]) => (
    <li key={to}>
      <NavLink end={to === '/' || to === ROLE_HOME[user?.role]} to={to}>
        {label}
      </NavLink>
    </li>
  ));
  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <div className="studio-brand-group">
          <Link className="studio-brand" to={signedIn ? ROLE_HOME[user.role] : '/'}>
            Grad<i>Studio</i>
          </Link>
          {signedIn && <span className="studio-chip">Studio</span>}
        </div>
        <nav className="studio-desktop-nav" aria-label="Điều hướng chính">
          <ul>{navigation}</ul>
        </nav>
        <div className="studio-header-actions">
          {signedIn && (
            <>
              {user.role === 'admin' && (
                <details className="studio-popover">
                  <summary className="studio-icon-button" aria-label="Thông báo">
                    <UiIcon name="bell" />
                  </summary>
                  <div className="studio-popover-panel">
                    <strong>Thông báo</strong>
                    <p>Dữ liệu thông báo đang chờ kết nối.</p>
                  </div>
                </details>
              )}
              <details className="studio-popover studio-account">
                <summary aria-label={'Tài khoản ' + user.name}>
                  <span className="studio-avatar" aria-hidden="true">
                    {user.name.trim().split(/\s+/).at(-1)?.[0]}
                  </span>
                  <span className="studio-account-copy">
                    <strong>{user.name}</strong>
                    <small>{roleNames[user.role]}</small>
                  </span>
                </summary>
                <div className="studio-popover-panel">
                  <strong>{user.name}</strong>
                  <small>{roleNames[user.role]}</small>
                  <button type="button" onClick={onSignOut}>
                    Đăng xuất
                  </button>
                </div>
              </details>
            </>
          )}
          <details className="studio-mobile-menu studio-popover">
            <summary className="studio-icon-button" aria-label="Menu">
              ☰
            </summary>
            <nav className="studio-popover-panel" aria-label="Menu">
              <ul>{navigation}</ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
