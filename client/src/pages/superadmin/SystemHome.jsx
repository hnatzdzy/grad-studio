import { Link } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import './superadmin.css';

// The home of the Superadmin: one link to each of the two screens of F11.
export default function SystemHome() {
  const { user } = useAuth();
  return (
    <section aria-labelledby="system-home-title">
      <h1 id="system-home-title">Quản trị hệ thống</h1>
      <p>Xin chào, {user.name}.</p>
      <ul className="system-links">
        <li>
          <Link className="button" to="/he-thong/tai-khoan">
            Tài khoản Admin
          </Link>
          <p>Xem danh sách Admin và tạo tài khoản mới.</p>
        </li>
        <li>
          <Link className="button" to="/he-thong/cai-dat">
            Cài đặt hệ thống
          </Link>
          <p>Giờ mở cửa và số giờ nhắc lịch trước buổi chụp.</p>
        </li>
      </ul>
    </section>
  );
}
