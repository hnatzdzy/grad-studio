import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../auth/roles.js';
import AdminNotifications from './AdminNotifications.jsx';

const roleNames = {
  admin: 'Quản lý studio',
  customer: 'Khách hàng',
  staff: 'Nhân viên',
  superadmin: 'Quản trị hệ thống',
};
export default function StudioHeader({
  onSignOut,
  onNotificationReadError,
  adminLinks = [],
  superadminLinks = [],
  staffLinks = [],
}) {
  const { pathname } = useLocation();
  const editingPhotos = pathname.startsWith('/staff/cong-viec/') && pathname.endsWith('-edit');
  const header = useRef(null);
  useEffect(() => {
    function closeMenus(event) {
      header.current?.querySelectorAll('details[open]').forEach((menu) => {
        if (event.type === 'keydown') {
          if (event.key === 'Escape') {
            menu.open = false;
            menu.querySelector('summary')?.focus();
          }
        } else if (!menu.contains(event.target)) menu.open = false;
      });
    }
    document.addEventListener('pointerdown', closeMenus);
    document.addEventListener('keydown', closeMenus);
    return () => {
      document.removeEventListener('pointerdown', closeMenus);
      document.removeEventListener('keydown', closeMenus);
    };
  }, []);
  const { status, user } = useAuth();
  const signedIn = status === 'signedIn';
  const links = signedIn
    ? [
        [ROLE_HOME[user.role], ROLE_HOME_LABEL[user.role]],
        ...(user.role === 'admin' ? adminLinks : []),
        ...(user.role === 'superadmin' ? superadminLinks : []),
        ...(user.role === 'staff' ? staffLinks : []),
      ]
    : [
        ['/', 'Trang chủ'],
        ['/dang-nhap', 'Đăng nhập'],
      ];
  const navigation = links.map(([to, label]) => (
    <li key={to}>
      {signedIn && user.role === 'staff' ? (
        <Link
          to={to}
          aria-current={
            (
              to === '/staff/anh'
                ? pathname === to || pathname.startsWith('/staff/anh-xem-truoc/') || editingPhotos
                : pathname === to || (pathname.startsWith('/staff/cong-viec/') && !editingPhotos)
            )
              ? 'page'
              : undefined
          }
        >
          {label}
        </Link>
      ) : (
        <NavLink end={to === '/' || to === ROLE_HOME[user?.role]} to={to}>
          {label}
        </NavLink>
      )}
    </li>
  ));
  return (
    <header className="studio-header" data-role={signedIn ? user.role : undefined} ref={header}>
      <div className="studio-header-inner">
        <div className="studio-brand-group">
          <Link className="studio-brand" to={signedIn ? ROLE_HOME[user.role] : '/'}>
            Grad<i>Studio</i>
          </Link>
          {signedIn && (
            <span className="studio-chip">
              {user.role === 'superadmin'
                ? 'Hệ thống'
                : user.role === 'staff'
                  ? 'Nhân viên'
                  : 'Studio'}
            </span>
          )}
        </div>
        <nav className="studio-desktop-nav" aria-label="Điều hướng chính">
          <ul>{navigation}</ul>
        </nav>
        <div className="studio-header-actions">
          {signedIn && (
            <>
              {user.role === 'admin' && (
                <AdminNotifications onReadError={onNotificationReadError} />
              )}
              <details name="studio-header-menu" className="studio-popover studio-account">
                <summary aria-label={'Tài khoản ' + user.name}>
                  <span className="studio-avatar" aria-hidden="true">
                    {user.name.trim().split(/\s+/).at(-1)?.[0]?.toLocaleUpperCase('vi')}
                  </span>
                  <span className="studio-account-copy">
                    <strong>{user.name}</strong>
                    {/* The Superadmin account is named after its role: say it once. */}
                    {user.name !== roleNames[user.role] && <small>{roleNames[user.role]}</small>}
                  </span>
                </summary>
                <div className="studio-popover-panel">
                  <p className="studio-account-heading">
                    <strong>{user.name}</strong>
                    {user.name !== roleNames[user.role] && (
                      <>
                        , <span>{roleNames[user.role]}</span>
                      </>
                    )}
                  </p>
                  <button type="button" onClick={onSignOut}>
                    Đăng xuất
                  </button>
                </div>
              </details>
            </>
          )}
          <details name="studio-header-menu" className="studio-mobile-menu studio-popover">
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
