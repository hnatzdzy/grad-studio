import { Link, NavLink, Outlet, useMatch, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../auth/roles.js';

// One layout for every screen: header with the navigation of the signed-in role,
// the main landmark, and the footer. The navigation only lists screens that exist.
export default function Layout() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const bookingRoute = useMatch('/admin/booking/*');
  const signedIn = status === 'signedIn';

  function handleSignOut() {
    signOut();
    navigate('/dang-nhap');
  }

  return (
    <>
      <header className={bookingRoute ? 'site-header a2-header' : 'site-header'}>
        <div className="container header-inner">
          <Link className="brand" to={signedIn ? ROLE_HOME[user.role] : '/'}>
            {bookingRoute ? (
              <>
                Grad<i>Studio</i>
              </>
            ) : (
              'GradStudio'
            )}
          </Link>
          {bookingRoute && (
            <>
              <span className="a2-studio">Studio</span>
              <details className="a2-menu">
                <summary aria-label="Menu Admin">☰</summary>
                <nav aria-label="Menu Admin">
                  <Link to="/quan-tri">Trang quản trị</Link>
                  <Link to="/admin/hoi-thoai">Hội thoại</Link>
                  <Link to="/admin/booking">Booking</Link>
                  <button className="button button-secondary" onClick={handleSignOut}>
                    Đăng xuất
                  </button>
                </nav>
              </details>
            </>
          )}
          <nav aria-label="Điều hướng chính">
            <ul className="nav-list">
              {signedIn ? (
                <li>
                  <NavLink end to={ROLE_HOME[user.role]}>
                    {ROLE_HOME_LABEL[user.role]}
                  </NavLink>
                </li>
              ) : (
                <>
                  <li>
                    <NavLink to="/" end>
                      Trang chủ
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/dang-nhap">Đăng nhập</NavLink>
                  </li>
                </>
              )}
              {signedIn && user.role === 'admin' && (
                <li>
                  <NavLink to="/admin/hoi-thoai">Hội thoại</NavLink>
                  <NavLink to="/admin/booking">Booking</NavLink>
                </li>
              )}
            </ul>
          </nav>
          {signedIn && (
            <div className="account">
              <span className="account-name">{user.name}</span>
              <button type="button" className="button button-secondary" onClick={handleSignOut}>
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="container site-main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>GradStudio, studio ảnh tốt nghiệp.</p>
        </div>
      </footer>
    </>
  );
}
