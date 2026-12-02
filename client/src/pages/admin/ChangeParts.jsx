import { useState } from 'react';
import { dateLabel, dayOf, money, resourceNames, stamp, timeRange } from './bookingFormat.js';

// Pieces shared by the two A4 dialogs.

export function ScheduleSummary({ booking, title }) {
  const day = dayOf(booking);
  return (
    <section className="a4-summary">
      <h3 className="a4-label">{title}</h3>
      {booking.items.length ? (
        <>
          <p className="a4-date">{dateLabel(day)}</p>
          <ul>
            {booking.items.map((item, n) => {
              const people = resourceNames(booking, item, 'staff');
              const rooms = resourceNames(booking, item, 'room');
              const itemDay = item.start.slice(0, 10);
              return (
                <li key={n}>
                  <span className="a4-item-name">{item.label}</span>
                  <span>
                    <strong className="a4-range">{timeRange(item)}</strong>
                    {itemDay !== day && <small>{dateLabel(itemDay)}</small>}
                    {people.length > 0 && <small>Người phụ trách: {people.join(', ')}</small>}
                    {rooms.length > 0 && <small>Phòng: {rooms.join(', ')}</small>}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="a3-caption">Chưa có mốc lịch nào.</p>
      )}
    </section>
  );
}

// PO 20 and 21: a payment still waiting inside its 15 minutes blocks both changes. The
// screen warns; the server decides at the time of the write, so the button stays usable.
export function PendingPayment({ booking, action }) {
  const [now] = useState(() => Date.now());
  const live = booking.payments.filter(
    (p) => p.status === 'Chờ thanh toán' && p.expiresAt && Date.parse(p.expiresAt) > now,
  );
  if (!live.length) return null;
  const last = live.reduce((a, b) => (Date.parse(a.expiresAt) > Date.parse(b.expiresAt) ? a : b));
  return (
    <div className="a4-warning">
      <p>
        <strong>Khách có khoản {money(last.amount)} đang chờ thanh toán.</strong>
      </p>
      <p>
        Khoản này hết hạn ngày {stamp(last.expiresAt)}. Khi còn hạn, hệ thống có thể từ chối{' '}
        {action}.
      </p>
    </div>
  );
}
