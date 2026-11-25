import { Link } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME } from '../auth/roles.js';

export default function NoAccess() {
  const { user } = useAuth();
  return (
    <section>
      <h1>Bạn không có quyền xem trang này</h1>
      <p>Trang này dành cho vai trò khác. Hãy quay về trang của bạn.</p>
      <Link className="button" to={ROLE_HOME[user.role]}>
        Về trang của tôi
      </Link>
    </section>
  );
}
