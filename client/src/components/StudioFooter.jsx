import { Link } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_HOME } from '../auth/roles.js';
import { STUDIO } from './public/studio.js';
import './public/public.css';

// The short footer of the Admin, staff and Superadmin screens: the word mark, "Studio ảnh tốt
// nghiệp" and the copyright row. It takes the public footer's background, type and gutters
// (public.css), so it lines up with the header as the public footer does.
export default function StudioFooter() {
  const { status, user } = useAuth();
  const home = status === 'signedIn' ? ROLE_HOME[user.role] : '/';
  return (
    <footer className="pub-footer studio-footer">
      <div className="pub-footer-grid studio-footer-grid">
        <div>
          <Link className="pub-logo" to={home}>
            Grad<span className="pub-logo-italic">Studio</span>
          </Link>
          <p className="pub-footer-tagline">Studio ảnh tốt nghiệp</p>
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
