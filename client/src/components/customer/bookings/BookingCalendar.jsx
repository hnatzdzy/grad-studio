import { useState } from 'react';
import { clock, day, Milestones, Status } from './BookingParts.jsx';

const vietnamDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const monthName = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  month: 'long',
  year: 'numeric',
});

export function bookingDate(booking) {
  const start = booking?.items[0]?.start;
  return start ? vietnamDate.format(new Date(start)) : '';
}

export function bookingsByDate(bookings) {
  const dates = new Map();
  for (const booking of bookings) {
    const date = bookingDate(booking);
    if (!dates.has(date)) dates.set(date, []);
    dates.get(date).push(booking);
  }
  for (const group of dates.values()) {
    group.sort((a, b) => Date.parse(a.items[0]?.start) - Date.parse(b.items[0]?.start));
  }
  return dates;
}

function bookingRooms(booking) {
  const resourceNames = new Map((booking.resourceDetails ?? []).map(({ id, name }) => [id, name]));
  const rooms = new Set(
    booking.items.flatMap(({ resources }) => resources.filter((key) => key.startsWith('room:'))),
  );
  return [...rooms].map((key) => resourceNames.get(key) ?? key);
}

function offsetDay(date, offset) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + offset);
  return shifted.toISOString().slice(0, 10);
}

function monday(date) {
  return offsetDay(date, -((new Date(date).getUTCDay() + 6) % 7));
}

function weekNumber(weekStart) {
  const thursday = new Date(offsetDay(weekStart, 3));
  const januaryFirst = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return Math.floor((thursday.getTime() - januaryFirst) / (7 * 24 * 60 * 60 * 1000)) + 1;
}

function WeekDays({ start, date, dates, onDate, disabled }) {
  return (
    <ol className="f7-week" aria-label="Tuần của buổi chụp">
      {Array.from({ length: 7 }, (_, i) => {
        const key = offsetDay(start, i);
        const count = dates.get(key)?.length ?? 0;
        const label = `${day(key)} · ${count} booking`;
        const tile = (
          <>
            <span>{i === 6 ? 'CN' : `T${i + 2}`}</span>
            <strong>{Number(key.slice(-2))}</strong>
            <span className="f7-calendar-dots" aria-hidden="true">
              {Array.from({ length: count }, (_, dot) => (
                <span key={dot} />
              ))}
            </span>
          </>
        );
        return (
          <li key={key} aria-label={!count ? label : undefined}>
            {count ? (
              <button
                className="f7-calendar-day"
                type="button"
                aria-label={label}
                aria-current={date === key ? 'date' : undefined}
                disabled={disabled}
                onClick={() => onDate(key)}
              >
                {tile}
              </button>
            ) : (
              <span className="f7-calendar-day">{tile}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function BookingScheduleRow({ booking, index, selected, onSelect, disabled }) {
  const [expanded, setExpanded] = useState(false);
  const { items, code } = booking;
  const first = items[0];
  const last = items.at(-1);
  const rooms = bookingRooms(booking);
  const panelId = `milestones-${code}`;
  return (
    <li className="f7-schedule-booking" data-selected={selected}>
      <div className="f7-schedule-summary">
        <button
          className="f7-schedule-select"
          type="button"
          aria-pressed={selected}
          disabled={disabled}
          onClick={() => onSelect(code)}
        >
          <span className="f7-schedule-badges">
            <span>Booking {index + 1}</span>
            <Status>{booking.status}</Status>
            {selected && <span className="f7-schedule-active">Đang xem</span>}
          </span>
          <span>
            <span className="f7-label">{code}</span> <strong>{booking.shootType}</strong>
          </span>
          {first && (
            <span>
              <strong>
                {clock(first.start)}–{clock(last.end)}
              </strong>
              {rooms.length > 0 && ` tại ${rooms.join(', ')}`}
            </span>
          )}
        </button>
        <button
          className="f7-calendar-control f7-disclosure"
          type="button"
          aria-label={`Lịch chi tiết của ${code}`}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded(!expanded)}
        >
          <span aria-hidden="true" />
        </button>
      </div>
      <div className="f7-schedule-timeline" id={panelId} hidden={!expanded}>
        <Milestones booking={booking} />
      </div>
    </li>
  );
}

export default function BookingCalendar({ dates, date, code, onSelect, disabled }) {
  const bookings = dates.get(date);
  const start = date ? monday(date) : '';
  const dated = [...dates.keys()].filter(Boolean).sort();
  const previous = date ? dated.findLast((key) => monday(key) < start) : undefined;
  const next = date ? dated.find((key) => monday(key) > start) : undefined;
  const onDate = (key) => {
    if (key !== date) onSelect(dates.get(key)[0].code);
  };

  return (
    <section className="f7-card f7-calendar" aria-labelledby="f7-calendar-heading">
      <div className="f7-row-head">
        <h2 id="f7-calendar-heading">
          {date
            ? monthName.format(new Date(date)).replace(/^tháng/u, 'Tháng')
            : 'Lịch đã thống nhất'}
        </h2>
        {date && (
          <div className="f7-calendar-navigation" role="group" aria-label="Chuyển tuần">
            <span className="f7-label">Tuần {weekNumber(start)}</span>
            {(previous || next) && (
              <>
                <button
                  type="button"
                  className="f7-calendar-control"
                  aria-label="Tuần có booking trước"
                  disabled={!previous || disabled}
                  onClick={() => onDate(previous)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="f7-calendar-control"
                  aria-label="Tuần có booking tiếp theo"
                  disabled={!next || disabled}
                  onClick={() => onDate(next)}
                >
                  ›
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {date && (
        <WeekDays start={start} date={date} dates={dates} onDate={onDate} disabled={disabled} />
      )}
      {date && dates.has('') && (
        <button
          className="cu-button cu-button-outline"
          disabled={disabled}
          onClick={() => onDate('')}
        >
          Booking chưa có ngày
        </button>
      )}
      {!date && dated.length > 0 && (
        <button
          className="cu-button cu-button-outline"
          disabled={disabled}
          onClick={() => onDate(dated[0])}
        >
          Xem booking đã có ngày
        </button>
      )}
      <div className="f7-row-head f7-calendar-date">
        <h3>{day(bookings[0].items[0]?.start)}</h3>
        <span className="f7-status">{bookings.length} booking trong ngày</span>
      </div>
      {bookings.length === 1 ? (
        <Milestones booking={bookings[0]} />
      ) : (
        <ul className="f7-schedule-list" aria-label="Booking trong ngày">
          {bookings.map((booking, index) => (
            <BookingScheduleRow
              key={booking.code}
              booking={booking}
              index={index}
              selected={code === booking.code}
              disabled={disabled}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
