import Select from '../../components/Select.jsx';
import { useState } from 'react';
import { checkAvailability, sendProposal } from '../../api/studio.js';

const vnTime = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 19) + '+07:00';
export function Milestones({ items }) {
  return (
    <ul className="a1-times">
      {items.map((item, n) => (
        <li key={n}>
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

function ResourceTimeline({ items, clashes = [] }) {
  const intervals = items.flatMap((item) =>
    item.resources.map((resource) => ({ resource, start: item.start, end: item.end })),
  );
  intervals.push(
    ...clashes.map((c) => ({ resource: c.resource, start: c.busyFrom, end: c.busyTo, busy: true })),
  );
  if (!intervals.length) return null;
  const start = Math.min(...intervals.map((i) => Date.parse(i.start)));
  const end = Math.max(...intervals.map((i) => Date.parse(i.end)));
  const axis = (ms) => vnTime(ms).slice(11, 16);
  return (
    <figure className="a1-timeline">
      <figcaption>
        Lịch đang xét ngày {vnTime(start).slice(0, 10).split('-').reverse().join('/')}
      </figcaption>
      <div className="a1-axis">
        <span>{axis(start)}</span>
        <span>{axis(end)}</span>
      </div>
      {[...new Set(intervals.map((i) => i.resource))].map((resource) => (
        <div className="a1-lane" key={resource}>
          <span>{resource}</span>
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
                />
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
  const initial = request?.preferredStart ?? offer.items[initialAnchor].start;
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
      <ResourceTimeline items={checked?.requested ?? offer.items} clashes={checked?.clashes} />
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
      <h2>Xếp lịch cho {thread.customerName}</h2>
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
          <p>{offer.package}</p>
          {current && (
            <p className="a1-badge" role="status">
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
