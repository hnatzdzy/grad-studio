import { Link, useParams } from 'react-router';
import { BOOKING_CODE } from '../../api/gallery.js';
import { useAuth } from '../../auth/useAuth.js';
import ChoosePhotosView from '../../components/customer/gallery/ChoosePhotosView.jsx';
import { galleryScope } from '../../components/customer/gallery/sessionScope.js';
import { useGallery } from '../../components/customer/gallery/useGallery.js';
import { usePreviewImages } from '../../components/customer/gallery/usePreviewImages.js';
import { usePaymentStart } from '../../components/customer/bookings/usePaymentStart.js';
import BookingCodeNotFound from './BookingCodeNotFound.jsx';

// K11, F9: /chon-anh/:code. Reads GET /api/bookings/{code}/gallery, keeps the draft next
// to the saved choice and saves it with PUT …/selection (useGallery); fetches each preview
// with the Bearer header when its frame comes near the screen (usePreviewImages). A code
// the contract refuses sends no request.
//
// F7 handles payment creation/redirect; the existing view still requires the API's
// canPayRemaining and a saved draft before it enables the callback.
export default function ChoosePhotosPage() {
  const { code = '' } = useParams();
  const { user } = useAuth();
  const valid = BOOKING_CODE.test(code);
  const scope = galleryScope(user, code);
  const gallery = useGallery(valid ? code : null, scope);
  const photos = usePreviewImages(scope);
  const payment = usePaymentStart(valid ? code : null);

  if (!valid) return <BookingCodeNotFound code={code} />;

  return (
    <ChoosePhotosView
      status={gallery.status}
      error={gallery.error}
      onRetry={gallery.reload}
      gallery={gallery.gallery}
      draft={gallery.draft}
      onDraftChange={gallery.setDraft}
      draftNotes={gallery.draftNotes}
      onNoteChange={gallery.setNote}
      save={gallery.save}
      onSave={gallery.onSave}
      pay={payment}
      onPayRemaining={() => payment.start('remaining')}
      notice={gallery.notice}
      images={photos.images}
      onNeedPhoto={photos.need}
      onRetryPhoto={photos.retry}
      backLink={
        <Link to={`/lich-chup/${code}`} className="cu-back cu-back-always">
          ← Xem chi tiết booking
        </Link>
      }
      progressLink={
        <Link to={`/nhan-anh/${code}`} className="cu-button cu-button-outline cu-button-block">
          Xem tiến độ nhận ảnh
        </Link>
      }
    />
  );
}
