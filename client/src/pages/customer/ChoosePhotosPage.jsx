import { Link, useParams } from 'react-router';
import { BOOKING_CODE } from '../../api/gallery.js';
import { useAuth } from '../../auth/useAuth.js';
import ChoosePhotosView from '../../components/customer/gallery/ChoosePhotosView.jsx';
import { galleryScope } from '../../components/customer/gallery/sessionScope.js';
import { useGallery } from '../../components/customer/gallery/useGallery.js';
import { usePreviewImages } from '../../components/customer/gallery/usePreviewImages.js';
import { usePaymentStart } from '../../components/customer/bookings/usePaymentStart.js';
import PaymentProviderDialog from '../../components/customer/bookings/PaymentProviderDialog.jsx';
import { usePaymentBooking } from '../../components/customer/gallery/usePaymentBooking.js';
import BookingCodeNotFound from './BookingCodeNotFound.jsx';

// K11, F9: /chon-anh/:code. Reads GET /api/bookings/{code}/gallery, keeps the draft next
// to the saved choice and saves it with PUT …/selection (useGallery); fetches each preview
// with the Bearer header when its frame comes near the screen (usePreviewImages). A code
// the contract refuses sends no request.
//
// The 70%: Vy's usePaymentStart (F7) opens the provider choice and sends the one POST; this
// page renders F7's PaymentProviderDialog with the customer booking read by
// usePaymentBooking (GET /api/bookings/{code}), and asks the hook not to navigate on a 409,
// so that the view shows the message, and the PO 37 resume link, beside the draft and notes.
// The view enables the POST only with the gallery's canPayRemaining, a saved draft, no live
// remaining attempt and the booking loaded; a live attempt is resumed by its link instead.
export default function ChoosePhotosPage() {
  const { code = '' } = useParams();
  const { user } = useAuth();
  const valid = BOOKING_CODE.test(code);
  const scope = galleryScope(user, code);
  const gallery = useGallery(valid ? code : null, scope);
  const photos = usePreviewImages(scope);
  const booking = usePaymentBooking(valid ? code : null, scope);
  const payment = usePaymentStart(valid ? code : null, { navigateOnConflict: false });
  const bookingReady = booking.status === 'ready' && booking.booking?.code === code;

  if (!valid) return <BookingCodeNotFound code={code} />;

  return (
    <>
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
        onPayRemaining={bookingReady ? () => payment.start('remaining') : undefined}
        payBooking={{ status: booking.status, error: booking.error, onRetry: booking.reload }}
        paymentLink={(id, className, label) => (
          <Link to={`/thanh-toan-thu/${id}`} className={className}>
            {label}
          </Link>
        )}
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
      {payment.choice && bookingReady && (
        <PaymentProviderDialog choice={payment.choice} booking={booking.booking} />
      )}
    </>
  );
}
