import { useRef, useState } from 'react';
import { getBooking, setFinalLink } from '../../api/studio.js';
import { bookingProgress } from './bookingFormat.js';

const paid = (booking, type) =>
  booking.payments.some((p) => p.type === type && p.status === 'Đã thanh toán');

// docs/api/bookings-admin.md (PO 29): the link is accepted only for a booking in
// 'Đã đặt lịch', with the deposit and the balance paid and the edit job 'Hoàn thành'.
// The server decides; these are the reasons the screen shows before sending.
function lockReasons(booking) {
  if (booking.status === 'Đã hủy') return ['Booking đã hủy.'];
  if (booking.status === 'Hoàn thành')
    return ['Booking đã hoàn thành, không thể thay đổi link ảnh.'];
  const reasons = [];
  if (booking.status !== 'Đã đặt lịch') reasons.push('Booking chưa ở trạng thái Đã đặt lịch.');
  if (!paid(booking, 'deposit')) reasons.push('Khách chưa thanh toán cọc.');
  if (!paid(booking, 'remaining')) reasons.push('Khách chưa thanh toán phần còn lại.');
  if (booking.progress?.editStatus !== 'Hoàn thành')
    reasons.push('Việc chỉnh ảnh chưa hoàn thành.');
  return reasons;
}

// The checks of the contract for finalFileUrl: an absolute https:// URL with a host,
// 1 to 2048 characters.
function linkError(value) {
  if (!value) return 'Hãy dán link thư mục ảnh hoàn thiện.';
  if (value.length > 2048) return 'Link dài tối đa 2048 ký tự.';
  const valid = /^https:\/\//i.test(value) && URL.canParse(value) && new URL(value).hostname;
  return valid ? '' : 'Link chưa đúng định dạng. Hãy dán địa chỉ bắt đầu bằng https://';
}

export default function FinalFileCard({ booking, onChange }) {
  const [draft, setDraft] = useState(null);
  // Prefer the published link, then the received candidate. Never replace a manual draft.
  const value =
    draft?.bookingCode === booking.code
      ? draft.value
      : (booking.finalFileUrl ?? booking.editingHandoff?.url ?? '');
  const [tried, setTried] = useState(false);
  const [serverField, setServerField] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const input = useRef(null);

  const reasons = lockReasons(booking);
  const locked = reasons.length > 0;
  const closed = booking.status === 'Hoàn thành' || booking.status === 'Đã hủy';
  const fieldError = serverField || (tried && !locked ? linkError(value.trim()) : '');
  const editing = booking.progress?.editing;
  // One message at the field at a time: why it is locked, what is wrong, or the hint.
  const describedBy = locked ? 'a3-link-lock' : fieldError ? 'a3-link-error' : 'a3-link-hint';

  async function submit(event) {
    event.preventDefault();
    if (locked || busy.current) return;
    setTried(true);
    setSaved(false);
    setError('');
    setServerField('');
    const url = value.trim();
    if (linkError(url)) {
      input.current?.focus();
      return;
    }
    // Preserve exactly what Admin submitted if a 409 refresh changes the candidate.
    setDraft({ bookingCode: booking.code, value });
    busy.current = true;
    setPending(true);
    try {
      const { booking: next } = await setFinalLink(booking.code, url);
      onChange(next);
      setDraft(null);
      setTried(false);
      setSaved(true);
    } catch (failure) {
      setServerField(failure.fields?.finalFileUrl ?? '');
      setError(failure.message);
      // The booking changed under the screen (409): read it again, keeping what was typed.
      if (failure.status === 409) {
        try {
          onChange((await getBooking(booking.code)).booking);
        } catch (refreshFailure) {
          setError(failure.message + ' ' + refreshFailure.message);
        }
      }
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <section className="a3-card a3-photos" aria-labelledby="a3-photos-title">
      <h2 id="a3-photos-title" className="a3-label">
        Ảnh và file cuối
      </h2>
      <p className="a3-caption">Tiến độ ảnh</p>
      <p className="a3-strong">
        {booking.status === 'Đã hủy'
          ? 'Booking đã hủy, không theo dõi tiến độ.'
          : bookingProgress(booking)}
      </p>
      {booking.status !== 'Đã hủy' && editing && editing.total > 0 && (
        <progress
          className="a3-progress"
          aria-label="Tiến độ chỉnh ảnh"
          max={editing.total}
          value={editing.done}
        />
      )}

      <div className="a3-delivery">
        {booking.editingHandoff ? (
          <div className="a3-saved">
            <p className="a3-strong">Link do nhân viên bàn giao</p>
            <a href={booking.editingHandoff.url} target="_blank" rel="noreferrer">
              Mở link kiểm tra
            </a>
            <p className="a3-caption">
              Link nội bộ, khách chỉ thấy sau khi bạn xác nhận gắn link cuối.
            </p>
          </div>
        ) : (
          <p className="a3-caption">
            Nhân viên chưa bàn giao link ảnh. Bạn vẫn có thể nhập link thủ công nếu đã có.
          </p>
        )}
        {booking.finalFileUrl && (
          <div className="a3-saved">
            <p className="a3-strong">Link đã gắn</p>
            <a href={booking.finalFileUrl} rel="noreferrer">
              {booking.finalFileUrl}
            </a>
          </div>
        )}
        <form onSubmit={submit} noValidate aria-busy={pending}>
          <div className="field">
            <label htmlFor="a3-link">Link thư mục ảnh hoàn thiện</label>
            <input
              ref={input}
              id="a3-link"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://"
              required
              disabled={locked}
              readOnly={pending}
              value={value}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={describedBy}
              onChange={(e) => {
                setDraft({ bookingCode: booking.code, value: e.target.value });
                setServerField('');
                setSaved(false);
              }}
            />
            {fieldError && (
              <p className="field-error" id="a3-link-error">
                {fieldError}
              </p>
            )}
            {!locked && !fieldError && (
              <p className="field-hint" id="a3-link-hint">
                Dán địa chỉ bắt đầu bằng https://
              </p>
            )}
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {/* A completed or cancelled booking is closed, not failing: one plain sentence,
              without the "not attached yet" heading next to a link that is attached. */}
          {locked && closed && (
            <p className="a3-caption" id="a3-link-lock">
              {reasons[0]}
            </p>
          )}
          {locked && !closed && (
            <div className="a3-lock" id="a3-link-lock">
              <p>{booking.finalFileUrl ? 'Chưa thay được link:' : 'Chưa gắn được link:'}</p>
              <ul>
                {reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
          {/* While a request is out the button stays focusable; submit() ignores it. */}
          <button
            type="submit"
            className="button a3-submit"
            disabled={locked}
            aria-disabled={pending || undefined}
            aria-describedby={locked ? 'a3-link-lock' : undefined}
          >
            {pending
              ? 'Đang lưu link…'
              : booking.finalFileUrl
                ? 'Thay link cho khách'
                : 'Gắn link cho khách'}
          </button>
          <p className={saved ? 'form-success' : 'visually-hidden'} role="status">
            {saved ? 'Đã lưu link ảnh hoàn thiện.' : ''}
          </p>
        </form>
      </div>
    </section>
  );
}
