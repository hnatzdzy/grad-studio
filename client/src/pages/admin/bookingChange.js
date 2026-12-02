import { useEffect, useRef, useState } from 'react';
import { getBooking } from '../../api/studio.js';
import { dayOf, isoAt } from './bookingFormat.js';

// The rules of docs/api/bookings-admin.md that the A4 screen shows before sending. The
// server decides again at the time of the write.
export const changeable = (booking) => ['Chờ cọc 30%', 'Đã đặt lịch'].includes(booking.status);

// Why the time of this booking cannot be changed, or '' when it can (PO 25).
export function rescheduleLock(booking) {
  if (booking.status === 'Đã hủy') return 'Booking đã hủy, không đổi lịch được.';
  if (booking.status === 'Hoàn thành') return 'Booking đã hoàn thành, không đổi lịch được.';
  if (!changeable(booking)) return 'Trạng thái booking không cho đổi lịch.';
  const shoot = booking.progress?.shootStatus;
  if (shoot === 'Đang làm') return 'Việc chụp ảnh đang làm nên không đổi lịch được.';
  if (shoot === 'Hoàn thành') return 'Việc chụp ảnh đã hoàn thành nên không đổi lịch được.';
  if (!booking.items.length) return 'Booking chưa có mốc lịch để đổi.';
  return '';
}

const DAY_FORM = /^\d{4}-\d{2}-\d{2}$/;
export const validDay = (day) => DAY_FORM.test(day) && Number.isFinite(Date.parse(day));

// The replacement schedule for a new shoot day and one start time for each milestone.
// Resources and durations stay; a milestone on another day than the shoot keeps its
// distance in days. An item is null while its day or time is not filled in.
export function newSchedule(booking, day, times) {
  const from = Date.parse(dayOf(booking));
  return booking.items.map((item, n) => {
    if (!validDay(day) || !times[n]) return null;
    const offset = Date.parse(item.start.slice(0, 10)) - from;
    const date = new Date(Date.parse(day) + offset).toISOString().slice(0, 10);
    const start = Date.parse(`${date}T${times[n]}:00+07:00`);
    if (!Number.isFinite(start)) return null;
    const length = Date.parse(item.end) - Date.parse(item.start);
    return { resources: item.resources, start: isoAt(start), end: isoAt(start + length) };
  });
}

// One write of a dialog: a second send is ignored while one is out, and after a 409 the
// booking is read again because it may have changed (a payment, a job, a cancellation).
export function useBookingWrite(code, onChange) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(null);
  const busy = useRef(false);

  // A dialog must not close while its write is out. Refusing the cancel event is not
  // enough: Chrome closes on a repeated Esc, so the key itself is stopped meanwhile.
  useEffect(() => {
    if (!pending) return;
    const keep = (event) => event.key === 'Escape' && event.preventDefault();
    window.addEventListener('keydown', keep, true);
    return () => window.removeEventListener('keydown', keep, true);
  }, [pending]);

  async function run(send, onSaved) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setFailure(null);
    try {
      const { booking } = await send();
      onSaved(booking);
    } catch (error) {
      let refresh = '';
      if (error.status === 409) {
        try {
          onChange((await getBooking(code)).booking);
        } catch (refreshFailure) {
          refresh = refreshFailure.message;
        }
      }
      setFailure({ error, refresh });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { pending, failure, clearFailure: () => setFailure(null), run };
}
