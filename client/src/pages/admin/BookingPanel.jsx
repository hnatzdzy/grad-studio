import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import Select from '../../components/Select.jsx';
import { createBooking, getConversation } from '../../api/studio.js';
import { lookupFrom, makeName } from './resourceNames.js';

const duties = { makeup: 'Trang điểm', shoot: 'Chụp ảnh', edit: 'Chỉnh ảnh' };

function lockReason({ status, bookingCode, currentProposal }) {
  if (bookingCode) return 'Hội thoại đã có booking ' + bookingCode + '.';
  if (status === 'Hoàn thành') return 'Hội thoại đã hoàn thành.';
  if (currentProposal?.status === 'invalidated')
    return currentProposal.invalidationReason ?? 'Khách đã gửi yêu cầu đổi giờ';
  if (currentProposal?.status === 'declined')
    return 'Khách đã từ chối giờ này. Hãy gửi đề xuất khác.';
  if (!currentProposal) return 'Chưa có đề xuất giờ để khách đồng ý.';
  if (currentProposal.status !== 'accepted' || status !== 'Đã chốt lịch')
    return 'Khách chưa đồng ý giờ đề xuất.';
  return '';
}

function listReason({ status, data }) {
  if (status === 'loading') return 'Chờ tải xong danh sách nhân viên.';
  if (status === 'error') return 'Cần tải được danh sách nhân viên để tạo booking.';
  if (!data?.staff.length) return 'Cần có nhân viên trong danh sách để tạo booking.';
  return '';
}

// bookings-admin.md: the make-up artist and the photographer must be on the agreed
// milestones. Anyone who edits photos may take the editing.
function candidates(staff, offer, duty) {
  const agreed = new Set(offer.items.flatMap((item) => item.resources));
  return staff.filter(
    (person) => person.jobs.includes(duty) && (duty === 'edit' || agreed.has(person.resource)),
  );
}

export default function BookingPanel({
  thread,
  pending,
  run,
  apply,
  resources,
  onBooked,
  bookingLinkRef,
}) {
  // The chosen account (userId) of each duty. Kept through errors and reloads of the list.
  const [ids, setIds] = useState({ makeup: '', shoot: '', edit: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const offer = thread.currentProposal;
  const request = thread.messages.findLast((m) => m.kind === 'bookingRequest')?.request;
  const shoot = offer?.items.find((item) => item.resources.some((r) => r.startsWith('room:')));
  const reason = lockReason(thread);
  // PO 32: only the proposal's saved snapshot drops make-up, never its list of extras.
  const keys = Object.keys(duties).filter((k) => k !== 'makeup' || offer?.makeupRequired !== false);
  // People are chosen only for an agreed offer without a booking, so only then are they read.
  const assigning = !thread.bookingCode && offer?.status === 'accepted';
  const list = assigning ? resources.data : null;
  const choices = Object.fromEntries(
    keys.map((k) => [k, list ? candidates(list.staff, offer, k) : []]),
  );
  // A choice that the current list or offer does not allow counts as not made.
  const chosen = Object.fromEntries(
    keys.map((k) => [k, choices[k].some((person) => person.userId === ids[k]) ? ids[k] : '']),
  );
  const rooms = [...new Set(offer?.items.flatMap((item) => item.resources) ?? [])]
    .filter((key) => key.startsWith('room:'))
    .map(makeName(offer?.resourceDetails, lookupFrom(resources)));
  const locked = reason || (assigning ? listReason(resources) : '');
  const controls = !!list?.staff.length;
  // API messages for anything without a control on screen are read out with the form error.
  const otherErrors = Object.entries(fields)
    .filter(
      ([name, message]) => message && !(controls && keys.some((k) => name === 'assignments.' + k)),
    )
    .map(([, message]) => message);
  const toFocus = useRef('');
  useEffect(() => {
    // A refused control takes focus once the controls are enabled again.
    if (pending || !toFocus.current) return;
    document.getElementById(toFocus.current)?.focus();
    toFocus.current = '';
  }, [pending, fields]);
  async function submit(event) {
    event.preventDefault();
    if (locked || pending) return;
    const unset = keys.filter((k) => !chosen[k]);
    if (unset.length) {
      setError('');
      setFields(
        Object.fromEntries(
          unset.map((k) => [
            'assignments.' + k,
            'Chọn người ' + duties[k].toLocaleLowerCase('vi') + '.',
          ]),
        ),
      );
      document.getElementById('a1-' + unset[0])?.focus();
      return;
    }
    await run('booking', async () => {
      setError('');
      setFields({});
      const assignments = Object.fromEntries(keys.map((k) => [k, chosen[k]]));
      try {
        const { booking } = await createBooking(thread.conversationId, assignments);
        apply({ ...thread, bookingCode: booking.code });
        onBooked();
      } catch (err) {
        setError(err.message);
        setFields(err.fields ?? {});
        const refused = keys.find((k) => err.fields?.['assignments.' + k]);
        toFocus.current = refused ? 'a1-' + refused : '';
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
        <>
          {error ? (
            // A second creation was refused: say so and name the booking that already exists.
            <>
              <p role="alert" className="form-error">
                {error}
              </p>
              <p>
                Booking hiện có: <strong>{thread.bookingCode}</strong>
              </p>
            </>
          ) : (
            <p className="a1-success" role="status">
              Mã booking <strong>{thread.bookingCode}</strong>
            </p>
          )}
          <Link
            ref={bookingLinkRef}
            className="button button-secondary"
            to={'/admin/booking/' + thread.bookingCode}
          >
            Xem booking
          </Link>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          {assigning && (
            <fieldset className="a1-assign">
              <legend>Phân công</legend>
              <AsyncView
                {...resources}
                onRetry={resources.reload}
                isEmpty={!list?.staff.length}
                loadingMessage="Đang tải danh sách nhân viên…"
                emptyMessage="Studio chưa có nhân viên nào để phân công."
              >
                {list && (
                  <>
                    {!!rooms.length && <p className="a1-rooms">Phòng chụp: {rooms.join(', ')}</p>}
                    {keys.map((key) => {
                      const message = fields['assignments.' + key];
                      const nobody = !choices[key].length;
                      const described = [nobody && 'none-' + key, message && 'err-' + key]
                        .filter(Boolean)
                        .join(' ');
                      return (
                        <div className="field" key={key}>
                          <label htmlFor={'a1-' + key}>{duties[key]}</label>
                          <Select
                            id={'a1-' + key}
                            value={chosen[key]}
                            disabled={!!pending}
                            required
                            aria-invalid={!!message}
                            aria-describedby={described || undefined}
                            onChange={(e) => {
                              setIds({ ...ids, [key]: e.target.value });
                              setFields({ ...fields, ['assignments.' + key]: '' });
                            }}
                          >
                            <option value="">Chọn người</option>
                            {choices[key].map((person) => (
                              <option key={person.userId} value={person.userId}>
                                {person.name}
                              </option>
                            ))}
                          </Select>
                          {nobody && (
                            <p className="field-hint" id={'none-' + key}>
                              Chưa có người phù hợp với lịch đã đồng ý.
                            </p>
                          )}
                          {message && (
                            <span className="field-error" id={'err-' + key}>
                              {message}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </AsyncView>
            </fieldset>
          )}
          {error && (
            <p role="alert" className="form-error">
              {[error, ...otherErrors].join(' ')}
            </p>
          )}
          {locked && <p id="a1-booking-reason">{locked}</p>}
          <button
            className="button"
            disabled={!!locked || !!pending}
            aria-describedby={locked ? 'a1-booking-reason' : undefined}
          >
            {pending === 'booking' ? 'Đang tạo…' : 'Tạo booking'}
          </button>
        </form>
      )}
    </section>
  );
}
