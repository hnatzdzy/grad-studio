import { Navigate, useLocation } from 'react-router';
import { useAuth } from './useAuth.js';
import NoAccess from '../pages/NoAccess.jsx';

// Guards a screen. Signed out: go to sign-in with ?next=<this path>, and come back
// after. Signed in with another role: the "no access" screen, never the screen itself.
export default function RequireRole({ roles, children }) {
  const { status, user, error, retry, byUser, expired } = useAuth();
  const location = useLocation();

  if (status === 'checking') {
    return (
      <section aria-busy="true">
        <h1>Đang kiểm tra đăng nhập</h1>
        <p className="async-status" role="status">
          Vui lòng chờ trong giây lát…
        </p>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section>
        <h1>Chưa kiểm tra được đăng nhập</h1>
        <div className="async-error" role="alert">
          <p>{error.message}</p>
          <button type="button" className="button" onClick={retry}>
            Thử lại
          </button>
        </div>
      </section>
    );
  }

  if (status === 'signedOut') {
    if (byUser) return <Navigate to="/dang-nhap" replace />;
    const next = encodeURIComponent(location.pathname + location.search);
    return (
      <Navigate
        to={`/dang-nhap?next=${next}`}
        replace
        state={{ sessionExpired: Boolean(expired) }}
      />
    );
  }

  if (!roles.includes(user.role)) return <NoAccess />;

  return children;
}
