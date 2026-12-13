import { useEffect, useRef, useState } from 'react';
import { getBookingCalendar } from '../../../api/bookingCalendar.js';
import './booking-calendar-export.css';

export default function BookingCalendarExport({ booking }) {
  const [phase, setPhase] = useState('idle');
  const busy = phase === 'loading';
  const [error, setError] = useState(null);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  if (booking.status !== 'Đã đặt lịch') return null;

  async function download() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPhase('loading');
    setError(null);
    try {
      const blob = await getBookingCalendar(booking.code, controller.signal);
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${booking.code}.ics`;
      document.body.append(link);
      link.click();
      link.remove();
      setPhase('started');
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setPhase('idle');
      if (failure.name !== 'AbortError') setError(failure);
    } finally {
      request.current = null;
    }
  }
  return (
    <div className="booking-calendar">
      <button
        type="button"
        className="cu-button cu-button-outline booking-calendar-download"
        onClick={download}
        aria-disabled={busy}
        aria-describedby="booking-calendar-note"
      >
        {busy ? 'Đang tải lịch…' : error ? 'Thử tải lại lịch (.ics)' : 'Tải lịch chụp (.ics)'}
      </button>
      <span className="visually-hidden" role="status">
        {busy ? 'Đang tải lịch…' : phase === 'started' ? 'Đã yêu cầu trình duyệt tải lịch.' : ''}
      </span>
      {error && (
        <p className="f7-alert" role="alert">
          {error.message}
        </p>
      )}
      <p id="booking-calendar-note" className="f7-small">
        Tải file để nhập vào ứng dụng lịch. Lịch đã nhập không tự cập nhật khi studio đổi giờ.
      </p>
      <details>
        <summary>Cách nhập vào Google Calendar</summary>
        <ol>
          <li>Mở Google Calendar trên máy tính và vào Cài đặt.</li>
          <li>Chọn Nhập và xuất, chọn file .ics vừa tải.</li>
          <li>Chọn lịch muốn thêm rồi bấm Nhập. Kiểm tra lại ngày, giờ và múi giờ Việt Nam.</li>
        </ol>
        <p className="f7-small">
          Nếu studio đổi giờ hoặc hủy lịch, bạn cần tự kiểm tra và sửa/xóa sự kiện đã nhập. Nhập lại
          có thể tạo sự kiện trùng tùy ứng dụng lịch.
        </p>
        <a
          href="https://support.google.com/calendar/answer/37118?hl=vi"
          target="_blank"
          rel="noreferrer"
        >
          Xem hướng dẫn của Google (mở trong thẻ mới)
        </a>
      </details>
    </div>
  );
}
