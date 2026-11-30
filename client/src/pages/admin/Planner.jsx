import Select from '../../components/Select.jsx';
import { useState } from 'react';
import { checkAvailability, sendProposal } from '../../api/studio.js';

const vnTime = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 19) + '+07:00';
export function Milestones({ items }) {
  return (
    <ul className="a1-times">
      {items.map((item, n) => (
        <li key={n}>
          <svg
            className="a1-step-icon"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          >
            {item.resources.some((r) => r.startsWith('room:')) ? (
              <>
                <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
                <circle cx="12" cy="13" r="3.5" />
              </>
            ) : (
              <path d="m9 3 1.8 5.2L16 10l-5.2 1.8L9 17l-1.8-5.2L2 10l5.2-1.8z M18 13l1.2 3.8L23 18l-3.8 1.2L18 23l-1.2-3.8L13 18l3.8-1.2z" />
            )}
          </svg>
          <span className="a1-time-range">
            {item.start.slice(11, 16)}–{item.end.slice(11, 16)}
          </span>
          <div>
            <strong>{item.label}</strong>
            <small>{item.resources.join(', ')}</small>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ResourceTimeline({ items, clashes = [], customerName }) {
  const intervals = items.flatMap((item) =>
    item.resources.map((resource) => ({ resource, start: item.start, end: item.end })),
  );
  intervals.push(
    ...clashes.map((c) => ({ resource: c.resource, start: c.busyFrom, end: c.busyTo, busy: true })),
  );
  if (!intervals.length) return null;
  const earliest = Math.min(...intervals.map((i) => Date.parse(i.start)));
  const date = vnTime(earliest).slice(0, 10);
  const start = Math.min(earliest, Date.parse(date + 'T07:30:00+07:00'));
  const end = Math.max(
    Date.parse(date + 'T18:30:00+07:00'),
    ...intervals.map((i) => Date.parse(i.end)),
  );
  const ticks = [8, 10, 12, 14, 16, 18];
  return (
    <figure className="a1-timeline">
      <figcaption className="a1-sr">
        Lịch đang xét ngày {date.split('-').reverse().join('/')}
      </figcaption>
      <div className="a1-key">
        <span>Giờ đang xét</span>
        <span className="busy">Trùng lịch</span>
      </div>
      <div className="a1-axis">
        {ticks.map((hour) => {
          const label = String(hour).padStart(2, '0') + ':00';
          const left =
            (100 * (Date.parse(date + 'T' + label + ':00+07:00') - start)) / (end - start);
          return (
            <span key={hour} style={{ left: left + '%' }}>
              {label}
            </span>
          );
        })}
      </div>
      {[...new Set(intervals.map((i) => i.resource))].map((resource) => (
        <div className="a1-lane" key={resource}>
          <span>
            {resource}
            <small>
              {resource.startsWith('room:')
                ? 'Phòng chụp'
                : items.find((item) => item.resources.includes(resource))?.label}
            </small>
          </span>
          <div className="a1-track">
            {intervals
              .filter((i) => i.resource === resource)
              .map((item, n) => (
                <span
                  key={n}
                  className={item.busy ? 'a1-bar busy' : 'a1-bar'}
                  style={{
                    left: ((Date.parse(item.start) - start) / (end - start)) * 100 + '%',
                    width:
                      ((Date.parse(item.end) - Date.parse(item.start)) / (end - start)) * 100 + '%',
                  }}
                  title={
                    (item.busy ? 'Bận ' : 'Đang xét ') +
                    item.start.slice(11, 16) +
                    '–' +
                    item.end.slice(11, 16)
                  }
                >
                  {item.busy ? 'Bận' : customerName.split(' ').at(-1)}
                </span>
              ))}
          </div>
        </div>
      ))}
    </figure>
  );
}

function TimeForm({ thread, offer, pending, run, apply }) {
  const request = thread.messages.findLast((m) => m.kind === 'bookingRequest')?.request;
  const initialAnchor = Math.max(
    0,
    offer.items.findIndex((i) => i.resources.some((r) => r.startsWith('room:'))),
  );
  const [anchor, setAnchor] = useState(initialAnchor);
  const plannedStart = offer.items[initialAnchor].start;
  const initial =
    thread.currentProposal?.status === 'accepted'
      ? plannedStart
      : (request?.preferredStart ?? plannedStart);
  const [day, setDay] = useState(initial.slice(0, 10));
  const [time, setTime] = useState(initial.slice(11, 16));
  const [checked, setChecked] = useState(null);
  const [error, setError] = useState('');
  const fixed = thread.bookingCode || thread.status === 'Hoàn thành';
  function change(set, value) {
    set(value);
    setChecked(null);
    setError('');
  }
  async function check(event) {
    event.preventDefault();
    await run('check', async () => {
      setChecked(null);
      setError('');
      const offset =
        Date.parse(day + 'T' + time + ':00+07:00') - Date.parse(offer.items[anchor].start);
      if (!Number.isFinite(offset)) {
        setError('Chọn ngày và giờ hợp lệ.');
        return;
      }
      const items = offer.items.map(({ resources, start, end }) => ({
        resources,
        start: vnTime(Date.parse(start) + offset),
        end: vnTime(Date.parse(end) + offset),
      }));
      try {
        const result = await checkAvailability(items);
        const candidate = result.available ? items : result.suggestion?.items;
        setChecked({
          ...result,
          requested: items,
          items: candidate?.map((item, n) => ({ ...item, label: offer.items[n].label })),
        });
      } catch (e) {
        setError([e.message, ...Object.values(e.fields ?? {})].join(' '));
      }
    });
  }
  async function send() {
    await run('proposal', async () => {
      setError('');
      try {
        const input = { packageId: offer.packageId, items: checked.items };
        if (offer.headcount !== undefined)
          input.headcount = request?.headcount ?? thread.currentProposal?.headcount;
        const { conversation } = await sendProposal(thread.conversationId, input);
        apply(conversation);
        setChecked(null);
      } catch (e) {
        setError([e.message, ...Object.values(e.fields ?? {})].join(' '));
        setChecked(null);
      }
    });
  }
  return (
    <>
      <ResourceTimeline
        items={checked?.requested ?? offer.items}
        clashes={checked?.clashes}
        customerName={thread.customerName}
      />
      {thread.currentProposal?.status === 'accepted' && (
        <div className="a1-agreed">
          <strong>Khách đã đồng ý lịch này</strong>
          {offer.items.map((item) => (
            <small key={item.start + item.label}>
              {item.label} {item.start.slice(11, 16)}–{item.end.slice(11, 16)}
            </small>
          ))}
        </div>
      )}
      <form onSubmit={check}>
        <fieldset disabled={!!pending || !!fixed} className="a1-controls">
          <legend>Kiểm tra người và phòng</legend>
          <div className="field">
            <label htmlFor="a1-anchor">Mốc tính giờ</label>
            <Select
              id="a1-anchor"
              value={anchor}
              onChange={(e) => change(setAnchor, Number(e.target.value))}
            >
              {offer.items.map((item, n) => (
                <option key={n} value={n}>
                  {item.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="a1-pair">
            <div className="field">
              <label htmlFor="a1-day">Ngày chụp</label>
              <input
                type="date"
                id="a1-day"
                required
                value={day}
                onChange={(e) => change(setDay, e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="a1-time">Giờ bắt đầu</label>
              <input
                type="time"
                id="a1-time"
                required
                value={time}
                onChange={(e) => change(setTime, e.target.value)}
              />
            </div>
          </div>
          <button className="button button-secondary">
            {pending === 'check' ? 'Đang kiểm tra…' : 'Kiểm tra lịch'}
          </button>
        </fieldset>
      </form>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {checked && (
        <div aria-live="polite">
          {checked.available ? (
            <p className="a1-success">Người và phòng đều trống ở giờ đã chọn.</p>
          ) : (
            <div className="a1-clash">
              <strong>Trùng lịch tài nguyên</strong>
              {checked.clashes.map((c, i) => (
                <p key={i}>{c.message}</p>
              ))}
            </div>
          )}
          {!!checked.items?.length && (
            <section className="a1-suggestion">
              <h3>{checked.available ? 'Lịch có thể gửi' : 'Gợi ý giờ trống'}</h3>
              {checked.suggestion?.note && <p>{checked.suggestion.note}</p>}
              <Milestones items={checked.items} />
              <button
                type="button"
                className="button"
                disabled={!!pending || !!fixed}
                onClick={send}
              >
                {pending === 'proposal' ? 'Đang gửi…' : 'Gửi đề xuất vào chat'}
              </button>
            </section>
          )}
        </div>
      )}
    </>
  );
}

export default function Planner({ thread, templates, ...actions }) {
  const [selected, setSelected] = useState('');
  const current = thread.currentProposal;
  const offer = current ?? templates.find((t) => t.proposalId === selected);
  return (
    <section className="a1-planner">
      <p className="a1-label">Lịch tài nguyên</p>
      <h2>
        {offer?.items[0]
          ? new Intl.DateTimeFormat('vi-VN', {
              weekday: 'long',
              day: '2-digit',
              month: '2-digit',
              timeZone: 'Asia/Ho_Chi_Minh',
            }).format(new Date(offer.items[0].start))
          : 'Xếp lịch cho ' + thread.customerName}
      </h2>
      {!current && (
        <div className="field">
          <label htmlFor="a1-template">Dùng gói và các mốc lịch từ đề xuất có sẵn</label>
          <Select id="a1-template" value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">Chọn lịch mẫu</option>
            {templates.map((t) => (
              <option key={t.proposalId} value={t.proposalId}>
                {t.package} ({t.items[0].start.slice(0, 10)}, {t.items[0].start.slice(11, 16)})
              </option>
            ))}
          </Select>
        </div>
      )}
      {offer && offer.items.length > 0 && (
        <>
          {current && (current.status !== 'accepted' || thread.bookingCode) && (
            <p className="a1-badge" data-state={current.status} role="status">
              {
                {
                  pending: 'Đang chờ khách xác nhận',
                  accepted: 'Khách đã đồng ý',
                  declined: 'Khách đã từ chối',
                }[current.status]
              }
            </p>
          )}
          {thread.bookingCode && <Milestones items={offer.items} />}
          {!thread.bookingCode && thread.status !== 'Hoàn thành' && (
            <TimeForm key={offer.proposalId} thread={thread} offer={offer} {...actions} />
          )}
        </>
      )}
    </section>
  );
}
