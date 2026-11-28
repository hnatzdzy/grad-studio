import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../auth/roles.js';

// The layout of sign-in, the role homes, Admin and the not-found screen: header with
// the navigation of the signed-in role, the main landmark, and the footer. The
// navigation only lists screens that exist. The F1 catalogue pages (/, /goi,
// /goi/:packageId) use components/public/PublicLayout.jsx instead.
export default function Layout() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const signedIn = status === 'signedIn';
  const seesCatalogue = !signedIn || user.role === 'customer';

  function handleSignOut() {
    signOut();
    navigate('/dang-nhap');
  }

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" to={signedIn ? ROLE_HOME[user.role] : '/'}>
            GradStudio
          </Link>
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
                </>
              )}
              {seesCatalogue && (
                <li>
                  <NavLink to="/goi">Gói chụp</NavLink>
                </li>
              )}
              {!signedIn && (
                <li>
                  <NavLink to="/dang-nhap">Đăng nhập</NavLink>
                </li>
              )}
              {signedIn && user.role === 'admin' && (
                <li>
                  <NavLink to="/admin/hoi-thoai">Hội thoại</NavLink>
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
