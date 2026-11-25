import { Link } from 'react-router';

// The visitor's home. Its catalogue (step G1) is built in F1.
export default function PublicHome() {
  return (
    <section>
      <h1>GradStudio</h1>
      <p>Studio ảnh tốt nghiệp: hỏi lịch, đặt cọc, chọn ảnh và nhận ảnh ở cùng một nơi.</p>
      <Link className="button" to="/dang-nhap">
        Đăng nhập
      </Link>
    </section>
  );
}
