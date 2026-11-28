import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../auth/roles.js';

// One layout for every screen: header with the navigation of the signed-in role,
// the main landmark, and the footer. The navigation only lists screens that exist.
// `wide`: the public catalogue pages (/, /goi, /goi/:packageId) lay out their own
// full-width sections, so main has no container or padding there.
export default function Layout({ wide = false }) {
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
      <main className={wide ? 'site-main-wide' : 'container site-main'}>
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
