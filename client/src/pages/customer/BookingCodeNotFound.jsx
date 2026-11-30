import { Link } from 'react-router';
import '../../components/customer/customer.css';

// /chon-anh/:code and /nhan-anh/:code with a code the contract refuses (not GS-<digits>):
// no request is sent, the screen says so.
export default function BookingCodeNotFound({ code }) {
  return (
    <section className="cu-g">
      <h1 className="cu-title">Không tìm thấy booking này</h1>
      <p className="cu-lead">
        Mã booking “{code}” không đúng định dạng. Mã booking có dạng GS-1024.
      </p>
      <Link to="/chat" className="cu-button cu-button-outline">
        Mở tin nhắn với studio
      </Link>
    </section>
  );
}
