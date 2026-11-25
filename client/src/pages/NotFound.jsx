import { Link } from 'react-router';

export default function NotFound() {
  return (
    <section>
      <h1>Không tìm thấy trang</h1>
      <p>Đường dẫn này không có trong GradStudio.</p>
      <Link className="button" to="/">
        Về trang chủ
      </Link>
    </section>
  );
}
