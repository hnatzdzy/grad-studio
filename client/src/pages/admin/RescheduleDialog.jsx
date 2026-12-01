import { useEffect, useRef, useState } from 'react';
import { changeSchedule, checkAvailability } from '../../api/studio.js';
import Modal from '../../components/Modal.jsx';
import { newSchedule, rescheduleLock, useBookingWrite, validDay } from './bookingChange.js';
import { dateLabel, dayOf, shootOf, shortDate, timeRange } from './bookingFormat.js';
import { PendingPayment, ScheduleSummary } from './ChangeParts.jsx';

const lower = (label) => label.toLocaleLowerCase('vi');

function duration(item) {
  const minutes = Math.round((Date.parse(item.end) - Date.parse(item.start)) / 60000);
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} giờ`, minutes % 60 && `${minutes % 60} phút`]
    .filter(Boolean)
    .join(' ');
}

// What the answer of the server says happened, read from its status.
function savedMessage(before, after) {
  const head = `Đã đổi lịch ${after.code}. Trạng thái booking: ${after.status}.`;
  if (after.status === 'Đã đặt lịch' && before.status !== after.status)
    return head + ' Hệ thống đã kiểm lại người và phòng rồi giữ chỗ ở giờ mới.';
  if (after.status === 'Chờ cọc 30%') return head + ' Booking chưa giữ chỗ.';
  return head;
}

// The PATCH names the first busy resource only. After a clash the availability check of
// docs/api/availability.md is asked for a free time; without one the refusal says to
// choose another day or time.
async function sendSchedule(code, items) {
  try {
    return await changeSchedule(code, items);
  } catch (error) {
    if (error.code === 'SLOT_CLASH') {
      error.suggestion = await checkAvailability(items).then(
        (result) => result.suggestion,
        () => null,
      );
    }
    throw error;
  }
}

// The suggested times as values of this form, or null when the form cannot express them.
function suggestedValues(booking, suggestion) {
  const items = suggestion?.items;
  if (!items || items.length !== booking.items.length) return null;
  const day = items[booking.items.indexOf(shootOf(booking))]?.start.slice(0, 10);
  const times = items.map((item) => item.start.slice(11, 16));
  const same = newSchedule(booking, day ?? '', times).every(
    (item, n) => item && Date.parse(item.start) === Date.parse(items[n].start),
  );
  return same ? { day, times } : null;
}

function consequences(booking) {
  if (booking.status === 'Đã đặt lịch')
    return [
      'Việc đã giao cho nhân viên chuyển sang giờ mới.',
      'Nhắc lịch chưa gửi được thay theo giờ mới. Nhắc đã gửi vẫn còn, khách nhận thêm một nhắc theo giờ mới.',
    ];
  const paid = booking.payments.some((p) => p.type === 'deposit' && p.status === 'Đã thanh toán');
  return paid
    ? [
        'Cọc đã thanh toán được giữ, khách không trả cọc lần nữa.',
        'Người và phòng còn trống ở giờ mới thì booking chuyển sang Đã đặt lịch. Trùng thì không đổi gì.',
      ]
    : ['Booking chưa có cọc nên đổi giờ vẫn chưa giữ chỗ.'];
}

export default function RescheduleDialog({ booking, returnFocus, onChange, onSaved, onClose }) {
  const [day, setDay] = useState(() => dayOf(booking));
  const [times, setTimes] = useState(() => booking.items.map((i) => i.start.slice(11, 16)));
  const [tried, setTried] = useState(false);
  const { pending, failure, clearFailure, run } = useBookingWrite(booking.code, onChange);
  const dayInput = useRef(null);
  const timeInputs = useRef([]);
  const alert = useRef(null);

  const lock = rescheduleLock(booking);
  const draft = newSchedule(booking, day, times);

  // The checks made before sending: every field filled in, the milestones still in their
  // order, and a schedule that differs from the current one.
  const dayError = validDay(day) ? '' : 'Chọn ngày chụp hợp lệ.';
  const timeError = booking.items.map((item, n) => {
    if (!times[n]) return `Chọn giờ bắt đầu ${lower(item.label)}.`;
    if (n && draft[n] && draft[n - 1] && draft[n].start < draft[n - 1].start)
      return `Sớm hơn mốc ${lower(booking.items[n - 1].label)}. Các mốc cần giữ đúng thứ tự.`;
    return '';
  });
  const same = draft.every(
    (item, n) => item && Date.parse(item.start) === Date.parse(booking.items[n].start),
  );
  const formError =
    tried && !dayError && !timeError.some(Boolean) && same
      ? 'Chọn ngày hoặc giờ khác lịch hiện tại.'
      : '';

  const error = failure?.error;
  const details = error?.code === 'SLOT_CLASH' ? error.details : null;
  // The milestones of the sent schedule that need the busy person or room at that time.
  const clashing = draft.map(
    (item) =>
      !!details &&
      !!item &&
      item.resources.includes(details.resource) &&
      Date.parse(item.start) < Date.parse(details.busyTo) &&
      Date.parse(details.busyFrom) < Date.parse(item.end),
  );
  const serverField = (n) =>
    ['start', 'end', 'resources']
      .map((key) => error?.fields?.[`items[${n}].${key}`])
      .filter(Boolean)
      .join(' ');
  const otherFields = Object.entries(error?.fields ?? {})
    .filter(([key]) => !/^items\[\d+\]\.(start|end|resources)$/.test(key))
    .map(([, message]) => message);
  const shownDayError = tried ? dayError : '';
  const free = suggestedValues(booking, error?.suggestion);

  // Fills the form; nothing is saved until the Admin confirms.
  function fillSuggestion() {
    setDay(free.day);
    setTimes(free.times);
    clearFailure();
    timeInputs.current[0]?.focus();
  }

  // After a refusal: bring the reason into view and, for a clash, go to the busy field.
  useEffect(() => {
    if (!failure) return;
    alert.current?.scrollIntoView({ block: 'nearest' });
    timeInputs.current.find((input) => input?.dataset.clash !== undefined)?.focus();
  }, [failure]);

  function submit(event) {
    event.preventDefault();
    if (lock || pending) return;
    setTried(true);
    const invalid = timeError.findIndex(Boolean);
    if (dayError || (same && invalid < 0)) dayInput.current?.focus();
    else if (invalid >= 0) timeInputs.current[invalid]?.focus();
    else {
      run(
        () => sendSchedule(booking.code, draft),
        (next) => onSaved(next, savedMessage(booking, next)),
      );
    }
  }

  return (
    <Modal
      title={
        <>
          Đổi lịch <span className="a4-code">{booking.code}</span>
        </>
      }
      description={`Khách: ${booking.customerName}`}
      busy={pending}
      returnFocus={returnFocus}
      onClose={onClose}
    >
      <form className="a4" noValidate onSubmit={submit} aria-busy={pending}>
        <ScheduleSummary booking={booking} title="Lịch hiện tại" />
        <PendingPayment booking={booking} action="đổi lịch" />

        <fieldset className="a4-fields">
          <legend className="a4-label">Lịch mới</legend>
          <div className="field">
            <label htmlFor="a4-day">Ngày chụp</label>
            <input
              ref={dayInput}
              id="a4-day"
              type="date"
              required
              readOnly={pending}
              disabled={!!lock}
              value={day}
              aria-invalid={shownDayError || formError ? true : undefined}
              aria-describedby={
                shownDayError ? 'a4-day-error' : formError ? 'a4-same' : 'a4-day-hint'
              }
              onChange={(e) => {
                setDay(e.target.value);
                clearFailure();
              }}
            />
            {shownDayError ? (
              <p className="field-error" id="a4-day-error">
                {shownDayError}
              </p>
            ) : (
              <p className="field-hint" id="a4-day-hint">
                {validDay(day) ? dateLabel(day) : 'Ngày, tháng và năm'}
              </p>
            )}
          </div>
          {booking.items.map((item, n) => {
            const message = serverField(n) || (tried ? timeError[n] : '');
            const id = `a4-time-${n}`;
            const next = draft[n];
            return (
              <div className="field" key={n}>
                <label htmlFor={id}>Giờ bắt đầu {lower(item.label)}</label>
                <input
                  ref={(element) => {
                    timeInputs.current[n] = element;
                  }}
                  id={id}
                  type="time"
                  required
                  readOnly={pending}
                  disabled={!!lock}
                  value={times[n] ?? ''}
                  data-clash={clashing[n] ? '' : undefined}
                  aria-invalid={message || clashing[n] ? true : undefined}
                  aria-describedby={
                    message ? id + '-error' : clashing[n] ? 'a4-failure' : id + '-hint'
                  }
                  onChange={(e) => {
                    setTimes(booking.items.map((_, i) => (i === n ? e.target.value : times[i])));
                    clearFailure();
                  }}
                />
                {message ? (
                  <p className="field-error" id={id + '-error'}>
                    {message}
                  </p>
                ) : (
                  <p className="field-hint" id={id + '-hint'}>
                    {next
                      ? `Giờ mới ${timeRange(next)}` +
                        (next.start.slice(0, 10) !== day
                          ? ` ngày ${shortDate(next.start.slice(0, 10))}`
                          : '') +
                        `, thời lượng ${duration(item)}`
                      : `Thời lượng ${duration(item)}`}
                  </p>
                )}
              </div>
            );
          })}
        </fieldset>

        {formError && (
          <p className="form-error" id="a4-same" role="alert">
            {formError}
          </p>
        )}
        {lock && (
          <p className="a4-warning" id="a4-lock">
            {lock}
          </p>
        )}
        {failure && (
          <div className="a4-alert" id="a4-failure" role="alert" ref={alert}>
            <p>
              <strong>Chưa đổi được lịch.</strong>
            </p>
            <p>{error.message}</p>
            {booking.items.map(
              (item, n) =>
                clashing[n] && (
                  <p key={n}>
                    Mốc bị trùng: {lower(item.label)} {timeRange(draft[n])} ngày{' '}
                    {shortDate(draft[n].start.slice(0, 10))}.
                  </p>
                ),
            )}
            {otherFields.map((message) => (
              <p key={message}>{message}</p>
            ))}
            {/* A refused write changes nothing; without an answer the screen cannot know. */}
            {error.status > 0 && <p>Lịch cũ vẫn được giữ nguyên.</p>}
            {error.code === 'SLOT_CLASH' && !error.suggestion && (
              <p>Chưa tìm được giờ trống gợi ý. Hãy chọn ngày hoặc giờ khác.</p>
            )}
            {failure.refresh && <p>{failure.refresh}</p>}
          </div>
        )}

        {error?.suggestion && (
          <div className="a4-suggestion" role="status">
            <h3 className="a4-label">Gợi ý giờ trống</h3>
            <p>{error.suggestion.note}</p>
            {free && (
              <button type="button" className="button button-secondary" onClick={fillSuggestion}>
                Điền giờ gợi ý
              </button>
            )}
          </div>
        )}

        <div className="a4-effects">
          <h3 className="a4-label">Khi xác nhận</h3>
          <p>
            Hệ thống kiểm tra lại người, phòng và giờ mở cửa. Không đạt thì lịch cũ được giữ nguyên.
          </p>
          <ul>
            {consequences(booking).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>

        <div className="modal-actions a4-footer">
          <button
            type="button"
            className="button button-secondary"
            disabled={pending}
            onClick={onClose}
          >
            Giữ lịch cũ
          </button>
          {/* While a request is out the button stays focusable; submit() ignores it. */}
          <button
            type="submit"
            className="button"
            disabled={!!lock}
            aria-disabled={pending || undefined}
            aria-describedby={lock ? 'a4-lock' : undefined}
          >
            {pending ? 'Đang đổi lịch…' : 'Xác nhận đổi lịch'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
