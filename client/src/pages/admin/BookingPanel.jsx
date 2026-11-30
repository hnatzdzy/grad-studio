import { useState } from 'react';
import { createBooking, getConversation } from '../../api/studio.js';

const duties = { makeup: 'Trang điểm', shoot: 'Chụp ảnh', edit: 'Chỉnh ảnh' };

function lockReason({ status, bookingCode, currentProposal }) {
  if (bookingCode) return 'Hội thoại đã có booking ' + bookingCode + '.';
  if (status === 'Hoàn thành') return 'Hội thoại đã hoàn thành.';
  if (currentProposal?.status === 'declined')
    return 'Khách đã từ chối giờ này. Hãy gửi đề xuất khác.';
  if (!currentProposal) return 'Chưa có đề xuất giờ để khách đồng ý.';
  if (currentProposal.status !== 'accepted' || status !== 'Đã chốt lịch')
    return 'Khách chưa đồng ý giờ đề xuất.';
  return '';
}

export default function BookingPanel({ thread, pending, run, apply }) {
  // Yến approved manual account IDs until Vy publishes the resource list and its account mapping.
  const [ids, setIds] = useState({ makeup: '', shoot: '', edit: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const offer = thread.currentProposal;
  const request = thread.messages.findLast((m) => m.kind === 'bookingRequest')?.request;
  const shoot = offer?.items.find((item) => item.resources.some((r) => r.startsWith('room:')));
  const reason = lockReason(thread);
  // PO 32: only the proposal's saved snapshot drops make-up, never its list of extras.
  const keys = Object.keys(duties).filter((k) => k !== 'makeup' || offer?.makeupRequired !== false);
  // API messages for anything without an input on screen are read out with the form error.
  const otherErrors = Object.entries(fields)
    .filter(([name, message]) => message && !keys.some((k) => name === 'assignments.' + k))
    .map(([, message]) => message);
  async function submit(event) {
    event.preventDefault();
    if (reason) return;
    await run('booking', async () => {
      setError('');
      const assignments = Object.fromEntries(keys.map((k) => [k, ids[k].trim()]));
      const invalid = Object.fromEntries(
        keys.filter((k) => !assignments[k]).map((k) => ['assignments.' + k, 'Nhập ID tài khoản.']),
      );
      setFields(invalid);
      if (Object.keys(invalid).length) return;
      try {
        const { booking } = await createBooking(thread.conversationId, assignments);
        apply({ ...thread, bookingCode: booking.code });
      } catch (err) {
        setError(err.message);
        setFields(err.fields ?? {});
        // A make-up error can mean a newer agreed proposal replaced the one on screen.
        if (err.status === 409 || err.fields?.['assignments.makeup']) {
          try {
            apply((await getConversation(thread.conversationId)).conversation);
          } catch (refreshError) {
            setError(err.message + ' ' + refreshError.message);
          }
        }
      }
    });
  }
  return (
    <section className="a1-booking" aria-label="Booking mới">
      <p className="a1-label">Booking mới</p>
      <h2>
        {request?.shootType
          ? 'Chụp ảnh ' + request.shootType.toLocaleLowerCase('vi')
          : 'Thông tin booking'}
      </h2>
      <p className="a1-caption">Liên kết với cuộc trò chuyện của {thread.customerName}.</p>
      {offer && (
        <dl className="a1-facts">
          <div>
            <dt>Khách hàng</dt>
            <dd>{thread.customerName}</dd>
          </div>
          {request?.shootType && (
            <div>
              <dt>Loại buổi chụp</dt>
              <dd>{request.shootType}</dd>
            </div>
          )}
          <div className="a1-wide">
            <dt>Gói</dt>
            <dd>{offer.package}</dd>
          </div>
          {shoot && (
            <>
              <div>
                <dt>Ngày chụp</dt>
                <dd>{shoot.start.slice(0, 10).split('-').reverse().join('/')}</dd>
              </div>
              <div>
                <dt>Giờ bắt đầu chụp</dt>
                <dd>{shoot.start.slice(11, 16)}</dd>
              </div>
            </>
          )}
          {offer.extras.length > 0 && (
            <div className="a1-wide">
              <dt>Dịch vụ thêm</dt>
              <dd>{offer.extras.join(', ')}</dd>
            </div>
          )}
          <div>
            <dt>Giá gói</dt>
            <dd>
              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                offer.price,
              )}
            </dd>
          </div>
        </dl>
      )}
      {thread.bookingCode ? (
        <p className="a1-success" role="status">
          Mã booking <strong>{thread.bookingCode}</strong>
        </p>
      ) : (
        <form onSubmit={submit} noValidate>
          {offer?.status === 'accepted' && (
            <fieldset className="a1-assign">
              <legend>Phân công theo ID tài khoản</legend>
              {keys.map((key) => (
                <div className="field" key={key}>
                  <label htmlFor={'a1-' + key}>{duties[key]}</label>
                  <input
                    id={'a1-' + key}
                    value={ids[key]}
                    disabled={!!pending}
                    required
                    aria-invalid={!!fields['assignments.' + key]}
                    aria-describedby={fields['assignments.' + key] ? 'err-' + key : undefined}
                    onChange={(e) => {
                      setIds({ ...ids, [key]: e.target.value });
                      setFields({ ...fields, ['assignments.' + key]: '' });
                    }}
                  />
                  {fields['assignments.' + key] && (
                    <span className="field-error" id={'err-' + key}>
                      {fields['assignments.' + key]}
                    </span>
                  )}
                </div>
              ))}
            </fieldset>
          )}
          {error && (
            <p role="alert" className="form-error">
              {[error, ...otherErrors].join(' ')}
            </p>
          )}
          {reason && <p id="a1-booking-reason">{reason}</p>}
          <button
            className="button"
            disabled={!!reason || !!pending}
            aria-describedby={reason ? 'a1-booking-reason' : undefined}
          >
            {pending === 'booking' ? 'Đang tạo…' : 'Tạo booking'}
          </button>
        </form>
      )}
    </section>
  );
}
