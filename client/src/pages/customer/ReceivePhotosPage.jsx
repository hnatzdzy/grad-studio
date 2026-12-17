import { Link, useParams } from 'react-router';
import { BOOKING_CODE } from '../../api/gallery.js';
import { useAuth } from '../../auth/useAuth.js';
import ReceivePhotosView from '../../components/customer/gallery/ReceivePhotosView.jsx';
import { galleryScope } from '../../components/customer/gallery/sessionScope.js';
import { useGallery } from '../../components/customer/gallery/useGallery.js';
import BookingCodeNotFound from './BookingCodeNotFound.jsx';

// K12, F9: /nhan-anh/:code. Reads GET /api/bookings/{code}/gallery and sends Nhận ảnh with
// POST …/receive. The status, the final link and whether Nhận ảnh is possible all come
// from the gallery; Hoàn thành and the glitter appear only after the server's 200, and a
// 409 reads the gallery again so the card shows the real state.
export default function ReceivePhotosPage() {
  const { code = '' } = useParams();
  const { user } = useAuth();
  const valid = BOOKING_CODE.test(code);
  const gallery = useGallery(valid ? code : null, galleryScope(user, code));

  if (!valid) return <BookingCodeNotFound code={code} />;

  return (
    <ReceivePhotosView
      status={gallery.status}
      error={gallery.error}
      onRetry={gallery.reload}
      gallery={gallery.gallery}
      receive={gallery.receive}
      onReceive={gallery.onReceive}
      backLink={
        <Link to={`/lich-chup/${code}`} className="cu-back cu-back-always">
          ← Xem chi tiết booking
        </Link>
      }
      chooseLink={
        <Link to={`/chon-anh/${code}`} className="cu-button">
          {gallery.gallery?.selection?.locked ? 'Xem ảnh đã chọn' : 'Chọn ảnh cần chỉnh'}
        </Link>
      }
    />
  );
}
