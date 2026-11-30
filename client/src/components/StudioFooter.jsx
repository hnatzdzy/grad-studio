import { Link } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME } from '../auth/roles.js';

export default function StudioFooter() {
  const { status, user } = useAuth();
  const home = status === 'signedIn' ? ROLE_HOME[user.role] : '/';
  return (
    <footer className="studio-footer">
      <div className="studio-footer-inner">
        <div>
          <Link className="studio-brand" to={home}>
            Grad<i>Studio</i>
          </Link>
          <p>Studio ảnh tốt nghiệp</p>
        </div>

        <small>© 2026 GradStudio</small>
      </div>
    </footer>
  );
}
