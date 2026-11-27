import { Link, NavLink, Outlet, useMatch, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../auth/roles.js';

// One layout for every screen: header with the navigation of the signed-in role,
// the main landmark, and the footer. The navigation only lists screens that exist.
export default function Layout() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const onDesk = useMatch('/admin/hoi-thoai') && user?.role === 'admin';
  const signedIn = status === 'signedIn';

  function handleSignOut() {
    signOut();
    navigate('/dang-nhap');
  }

  return (
    <>
      <header className={onDesk ? 'site-header a1-masthead' : 'site-header'}>
        <div className="container header-inner">
          <Link className="brand" to={signedIn ? ROLE_HOME[user.role] : '/'}>
            {onDesk ? (
              <>
                Grad<i>Studio</i>
              </>
            ) : (
              'GradStudio'
            )}
          </Link>
          {onDesk && <span className="a1-studio">Studio</span>}
          {onDesk && (
            <details className="a1-menu">
              <summary aria-label="Menu Admin">☰</summary>
              <nav aria-label="Menu Admin">
                <strong>{user.name}</strong>
                <Link to={ROLE_HOME.admin}>{ROLE_HOME_LABEL.admin}</Link>
                <Link
                  to="/admin/hoi-thoai"
                  onClick={(event) =>
                    event.currentTarget.closest('details').removeAttribute('open')
                  }
                >
                  Hội thoại
                </Link>
                <button type="button" onClick={handleSignOut}>
                  Đăng xuất
                </button>
              </nav>
            </details>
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
                </li>
              )}
            </ul>
          </nav>
          {onDesk && (
            <details className="a1-profile">
              <summary>
                <span className="a1-avatar" aria-hidden="true">
                  {user.name.trim().split(/\s+/).at(-1)?.[0]}
                </span>
                <span>
                  <strong>{user.name}</strong>
                  <small>Quản lý studio</small>
                </span>
              </summary>
              <button className="button button-secondary" onClick={handleSignOut}>
                Đăng xuất
              </button>
            </details>
          )}
          {signedIn && !onDesk && (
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
