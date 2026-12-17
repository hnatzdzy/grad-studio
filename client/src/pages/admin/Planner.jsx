import Select from '../../components/Select.jsx';
import AsyncView from '../../components/AsyncView.jsx';
import { useEffect, useRef, useState } from 'react';
import { checkAvailability, sendProposal } from '../../api/studio.js';
import { getCatalogue } from '../../api/catalogue.js';
import { useApi } from '../../api/useApi.js';
import { formatDuration } from '../../components/catalogue/format.js';
import { makeName } from './resourceNames.js';

const MAKEUP = 'Trang điểm';
const SHOOT = 'Chụp ảnh';
const WHOLE = /^\d+$/;
// The control each message of the proposal form is shown next to.
const FIELD_IDS = {
  packageId: 'a1-offer-package',
  headcount: 'a1-offer-headcount',
  makeup: 'a1-offer-makeup',
  shoot: 'a1-offer-shoot',
  day: 'a1-day',
  time: 'a1-time',
};

const vnTime = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 19) + '+07:00';
const hasRoom = (item) => item.resources.some((r) => r.startsWith('room:'));

// The offer form borrows people, rooms and the make-up length from offers already sent, since
// a milestone has no kind: one with a room is a shoot, and one without a room in an offer that
// needs make-up is the make-up, together with its length.
function borrow(offers, wanted, keyOf) {
  const found = new Map();
  for (const offer of offers) {
    for (const item of offer.items) {
      if (!wanted(offer, item)) continue;
      const minutes = (Date.parse(item.end) - Date.parse(item.start)) / 60000;
      const value = keyOf(item.resources.join(', '), minutes);
      if (!found.has(value)) found.set(value, { value, resources: item.resources, minutes });
    }
  }
  return [...found.values()];
}

// What the form starts from: the newer of the customer's last request and the last offer.
function startingPoint({ messages, currentProposal: current }) {
  const requestAt = messages.findLastIndex((m) => m.kind === 'bookingRequest');
  const request = messages[requestAt]?.request;
  const newRequest =
    Boolean(request) && requestAt > messages.findLastIndex((m) => m.kind === 'proposal');
  const shoot = current?.items.find(hasRoom) ?? current?.items[0];
  const agreed = current?.status === 'accepted' && !newRequest;
  return {
    request,
    newRequest,
    packageId: (newRequest ? request.packageId : current?.packageId) ?? '',
    headcount: (newRequest ? request.headcount : current?.headcount) ?? request?.headcount ?? '',
    at: agreed ? shoot?.start : (request?.preferredStart ?? shoot?.start),
  };
}

export function Milestones({ items, name }) {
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
            {hasRoom(item) ? (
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
            <small>{item.resources.map(name).join(', ')}</small>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ResourceTimeline({ items, clashes = [], customerName, name }) {
  const intervals = items.flatMap((item) =>
    item.resources.map((resource) => ({ resource, start: item.start, end: item.end })),
  );
  intervals.push(
    ...clashes.map((c) => ({ resource: c.resource, start: c.busyFrom, end: c.busyTo, busy: true })),
  );
  // Nothing to draw yet: say what makes the timeline appear instead of leaving a gap.
  if (!intervals.length) {
    return <p className="a1-timeline-empty">Chọn gói, ngày và giờ để xem lịch người và phòng.</p>;
  }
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
      {/* A range longer than the usual day packs the hours closer: label every other one. */}
      <div className={'a1-axis' + (end - start > 11 * 3600000 ? ' is-long' : '')}>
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
            {name(resource)}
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

function focusField(id) {
  const field = document.getElementById(id);
  const target = field?.disabled ? document.getElementById(id + '-error') : field;
  target?.focus();
}

function FieldError({ name, message }) {
  if (!message) return null;
  return (
    <p className="field-error" tabIndex={-1} id={FIELD_IDS[name] + '-error'}>
      {message}
    </p>
  );
}

// Why the checked times cannot be used, one block per milestone. itemIndex points into the
// request, so a milestone shows its clashes and its opening-hours reason together.
function Refusal({ items, clashes, outsideHours }) {
  const reasons = [...clashes, ...outsideHours];
  let title = 'Giờ này chưa dùng được';
  if (clashes.length && outsideHours.length) title = 'Trùng lịch và ngoài giờ mở cửa';
  else if (clashes.length) title = 'Trùng lịch tài nguyên';
  else if (outsideHours.length) title = 'Ngoài giờ mở cửa';
  return (
    <div className="a1-clash">
      <strong>{title}</strong>
      <ul>
        {items.map((item, n) => {
          const own = reasons.filter((reason) => reason.itemIndex === n);
          if (!own.length) return null;
          return (
            <li key={n}>
              <span>Mốc {item.label.toLocaleLowerCase('vi')}</span>
              {own.map((reason, i) => (
                <p key={i}>{reason.message}</p>
              ))}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const DAY_NAME = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});

// The top of the panel. `at` is a time on the day being looked at, if there is one.
function Heading({ thread, at }) {
  const current = thread.currentProposal;
  const time = Date.parse(at);
  return (
    <>
      <p className="a1-label">Lịch tài nguyên</p>
      <h2>
        {Number.isFinite(time) ? DAY_NAME.format(time) : 'Xếp lịch cho ' + thread.customerName}
      </h2>
      {current && (current.status !== 'accepted' || thread.bookingCode) && (
        <p className="a1-badge" data-state={current.status} role="status">
          {
            {
              pending: 'Đang chờ khách xác nhận',
              accepted: 'Khách đã đồng ý',
              declined: 'Khách đã từ chối',
              invalidated: 'Đề xuất đã vô hiệu',
            }[current.status]
          }
        </p>
      )}
      {current?.invalidationReason && <p role="status">{current.invalidationReason}</p>}
    </>
  );
}

function makeupReason(pkg, requested) {
  if (requested) return 'Khách đã chọn trang điểm trong yêu cầu gần nhất.';
  if (!pkg) return 'Chọn gói chụp để xác định có cần trang điểm hay không.';
  if (pkg.includesMakeup === true) return 'Gói chụp đã bao gồm trang điểm.';
  if (pkg.includesMakeup === false)
    return 'Gói chụp không bao gồm trang điểm và khách chưa chọn thêm.';
  return 'Chưa có thông tin trang điểm của gói. Hãy kiểm tra trước khi chọn.';
}

function ProposalForm({ thread, packages, offers, pending, run, apply, lookup, onSent }) {
  const [from] = useState(() => startingPoint(thread));
  const current = thread.currentProposal;
  const [packageId, setPackageId] = useState(() =>
    packages.some((p) => p.packageId === from.packageId) ? from.packageId : '',
  );
  const [headcount, setHeadcount] = useState(String(from.headcount));
  // Only the preserved PA#3 mock lacks the package flag.
  const [makeupChoice, setMakeupChoice] = useState(null);
  const [source, setSource] = useState({});
  const [anchor, setAnchor] = useState('shoot');
  const [day, setDay] = useState(from.at?.slice(0, 10) ?? '');
  const [time, setTime] = useState(from.at?.slice(11, 16) ?? '');
  const [edited, setEdited] = useState(false);
  const [tried, setTried] = useState(false);
  const [checked, setChecked] = useState(null);
  const [refused, setRefused] = useState({});
  const [error, setError] = useState('');
  const toFocus = useRef('');
  useEffect(() => {
    // A refused field takes focus once the controls are enabled again.
    if (pending || !toFocus.current) return;
    focusField(toFocus.current);
    toFocus.current = '';
  }, [pending, refused]);

  const pkg = packages.find((p) => p.packageId === packageId);
  const perPerson = pkg?.pricing === 'perPerson';
  const requested = !!from.request?.extras?.includes(MAKEUP);
  const manual = !!pkg && !requested && typeof pkg.includesMakeup !== 'boolean';
  const makeup = manual
    ? (makeupChoice ?? (current?.packageId === packageId && current.makeupRequired === true))
    : requested || pkg?.includesMakeup === true;
  // This thread's offer first, then offers of the same package, then the others.
  const rank = (offer) => (offer === current ? 0 : offer.packageId === packageId ? 1 : 2);
  const known = [...(current ? [current] : []), ...offers].sort((a, b) => rank(a) - rank(b));
  const nameIn = makeName(
    known.flatMap((offer) => offer.resourceDetails ?? []),
    lookup,
  );
  // The pickers and the suggestion read the names of GET /api/availability/resources.
  const nameList = makeName(null, lookup);
  const shoots = borrow(
    known,
    (_, item) => hasRoom(item),
    (names) => names,
  );
  const artists = borrow(
    known,
    (offer, item) => offer.makeupRequired === true && !hasRoom(item),
    (names, minutes) => names + ' ' + minutes,
  );
  const shoot = shoots.find((o) => o.value === source.shoot) ?? shoots[0];
  const artist = artists.find((o) => o.value === source.artist) ?? artists[0];

  // The make-up ends when the shoot starts; the typed time belongs to the chosen milestone.
  function milestones() {
    const at = Date.parse(day + 'T' + time + ':00+07:00');
    if (!pkg || !shoot || (makeup && !artist) || !Number.isFinite(at)) return null;
    const lead = makeup ? artist.minutes * 60000 : 0;
    const shootAt = anchor === 'makeup' ? at + lead : at;
    const items = [
      {
        label: SHOOT,
        resources: shoot.resources,
        start: vnTime(shootAt),
        end: vnTime(shootAt + pkg.durationMinutes * 60000),
      },
    ];
    if (makeup)
      items.unshift({
        label: MAKEUP,
        resources: artist.resources,
        start: vnTime(shootAt - lead),
        end: vnTime(shootAt),
      });
    return items;
  }
  const draft = milestones();

  function problems() {
    const found = {};
    if (!pkg) found.packageId = 'Chọn gói chụp.';
    if (perPerson) {
      const { min, max } = pkg.headcountLimits;
      const count = headcount.trim();
      if (!WHOLE.test(count) || Number(count) < min || Number(count) > max)
        found.headcount = `Nhập số người nguyên từ ${min} đến ${max}.`;
    }
    if (!shoot) found.shoot = 'Chưa có đề xuất nào để lấy người chụp và phòng.';
    if (makeup && !artist) found.makeup = 'Chưa có đề xuất nào để lấy người trang điểm.';
    if (!day) found.day = 'Chọn ngày chụp.';
    if (!time) found.time = 'Chọn giờ bắt đầu.';
    return found;
  }
  const missing = problems();
  const messages = { ...(tried ? missing : {}), ...refused };
  // A missing source cannot be typed in, so it is said before the first try.
  if (!shoot) messages.shoot = missing.shoot;
  if (makeup && !artist) messages.makeup = missing.makeup;
  const invalid = (name) => ({
    'aria-invalid': !!messages[name],
    'aria-describedby': messages[name] ? FIELD_IDS[name] + '-error' : undefined,
  });

  function clearResult() {
    setChecked(null);
    setError('');
    setRefused({});
  }
  function change(set, value) {
    set(value);
    setEdited(true);
    clearResult();
  }
  function stopAtProblem() {
    setTried(true);
    const first = Object.keys(missing)[0];
    if (first) focusField(FIELD_IDS[first]);
    return !!first;
  }
  async function check(event) {
    event.preventDefault();
    clearResult();
    if (stopAtProblem()) return;
    if (!draft) {
      setError('Chọn ngày và giờ hợp lệ.');
      return;
    }
    await run('check', async () => {
      try {
        const result = await checkAvailability(
          draft.map(({ resources, start, end }) => ({ resources, start, end })),
        );
        const candidate = result.available ? draft : result.suggestion?.items;
        setChecked({
          ...result,
          requested: draft,
          items: candidate?.map((item, n) => ({ ...item, label: draft[n].label })),
        });
      } catch (e) {
        const startMessages = new Set();
        const otherMessages = [];
        for (const [field, message] of Object.entries(e.fields ?? {})) {
          if (e.status === 400 && /^items\[\d+\]\.start$/.test(field)) {
            startMessages.add(message);
          } else {
            otherMessages.push(message);
          }
        }
        if (startMessages.size) {
          setRefused({ time: [...startMessages].join(' ') });
          toFocus.current = FIELD_IDS.time;
        }
        if (!startMessages.size || otherMessages.length) {
          setError([e.message, ...otherMessages].join(' '));
        }
      }
    });
  }
  async function send() {
    // The headcount may have changed since the check.
    if (stopAtProblem()) return;
    await run('proposal', async () => {
      setError('');
      setRefused({});
      try {
        const input = { packageId, items: checked.items };
        if (perPerson) input.headcount = Number(headcount);
        const { conversation } = await sendProposal(thread.conversationId, input);
        apply(conversation);
        onSent?.();
      } catch (e) {
        const onField = {};
        const others = [];
        for (const [name, message] of Object.entries(e.fields ?? {})) {
          // The make-up rules of the contract answer under items.
          const field = name === 'items' ? 'makeup' : name;
          if (field === 'packageId' || field === 'makeup' || (field === 'headcount' && perPerson))
            onField[field] = message;
          else others.push(message);
        }
        setRefused(onField);
        toFocus.current = FIELD_IDS[Object.keys(onField)[0]] ?? '';
        setError([e.message, ...others].join(' '));
        // After a clash, a closed hour or a make-up refusal, these milestones cannot be sent.
        if (e.status === 409 || onField.makeup) setChecked(null);
      }
    });
  }
  // Until something is changed, the offer on the table stays on the timeline.
  const shown =
    checked?.requested ?? (!edited && !from.newRequest && current ? current.items : (draft ?? []));
  return (
    <>
      {/* The day of the timeline; without a timeline, the day typed in the form. */}
      <Heading thread={thread} at={shown[0]?.start ?? (day && day + 'T00:00:00+07:00')} />
      <ResourceTimeline
        items={shown}
        clashes={checked?.clashes}
        customerName={thread.customerName}
        name={nameIn}
      />
      {current?.status === 'accepted' && (
        <div className="a1-agreed">
          <strong>Khách đã đồng ý lịch này</strong>
          {current.items.map((item) => (
            <small key={item.start + item.label}>
              {item.label} {item.start.slice(11, 16)}–{item.end.slice(11, 16)}
            </small>
          ))}
        </div>
      )}
      <form onSubmit={check} noValidate>
        <fieldset disabled={!!pending} className="a1-controls">
          <legend>Soạn đề xuất</legend>
          <div className="field">
            <label htmlFor="a1-offer-package">Gói chụp</label>
            <Select
              id="a1-offer-package"
              value={packageId}
              {...invalid('packageId')}
              onChange={(e) => {
                change(setPackageId, e.target.value);
                setMakeupChoice(null);
                setAnchor('shoot');
                setSource({});
              }}
            >
              <option value="">Chọn gói</option>
              {packages.map((p) => (
                <option key={p.packageId} value={p.packageId}>
                  {p.name}
                </option>
              ))}
            </Select>
            {pkg && (
              <p className="field-hint">Thời lượng chụp: {formatDuration(pkg.durationMinutes)}</p>
            )}
            <FieldError name="packageId" message={messages.packageId} />
          </div>
          {perPerson && (
            <div className="field">
              <label htmlFor="a1-offer-headcount">Số người</label>
              <input
                id="a1-offer-headcount"
                inputMode="numeric"
                value={headcount}
                {...invalid('headcount')}
                onChange={(e) => {
                  // The count leaves the checked times as they are.
                  setHeadcount(e.target.value);
                  setError('');
                  setRefused({});
                }}
              />
              <FieldError name="headcount" message={messages.headcount} />
            </div>
          )}
          <div className="a1-option">
            <label htmlFor="a1-offer-makeup">
              <input
                type="checkbox"
                id="a1-offer-makeup"
                checked={makeup}
                disabled={!manual}
                aria-invalid={!!messages.makeup}
                aria-describedby={
                  messages.makeup ? 'a1-offer-makeup-error a1-makeup-hint' : 'a1-makeup-hint'
                }
                onChange={(e) => {
                  change(setMakeupChoice, e.target.checked);
                  setAnchor('shoot');
                }}
              />
              <span>Có mốc trang điểm</span>
            </label>
            <FieldError name="makeup" message={messages.makeup} />
            <p className="field-hint" id="a1-makeup-hint">
              {makeupReason(pkg, requested)}
            </p>
          </div>
          {makeup && artist && (
            <div className="field">
              <label htmlFor="a1-offer-artist">Người trang điểm và thời lượng</label>
              <Select
                id="a1-offer-artist"
                value={artist.value}
                onChange={(e) => change(setSource, { ...source, artist: e.target.value })}
              >
                {artists.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.resources.map(nameList).join(', ') + ', ' + formatDuration(o.minutes)}
                  </option>
                ))}
              </Select>
            </div>
          )}
          {shoot ? (
            <div className="field">
              <label htmlFor="a1-offer-shoot">Người chụp và phòng</label>
              <Select
                id="a1-offer-shoot"
                value={shoot.value}
                onChange={(e) => change(setSource, { ...source, shoot: e.target.value })}
              >
                {shoots.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.resources.map(nameList).join(', ')}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <FieldError name="shoot" message={messages.shoot} />
          )}
          <p className="field-hint">Người và phòng lấy từ các đề xuất đã gửi.</p>
        </fieldset>
        <fieldset disabled={!!pending} className="a1-controls">
          <legend>Kiểm tra người và phòng</legend>
          {makeup && (
            <div className="field">
              <label htmlFor="a1-anchor">Mốc tính giờ</label>
              <Select
                id="a1-anchor"
                value={anchor}
                onChange={(e) => change(setAnchor, e.target.value)}
              >
                <option value="makeup">{MAKEUP}</option>
                <option value="shoot">{SHOOT}</option>
              </Select>
            </div>
          )}
          <div className="a1-pair">
            <div className="field">
              <label htmlFor="a1-day">Ngày chụp</label>
              <input
                type="date"
                id="a1-day"
                required
                value={day}
                {...invalid('day')}
                onChange={(e) => change(setDay, e.target.value)}
              />
              <FieldError name="day" message={messages.day} />
            </div>
            <div className="field">
              <label htmlFor="a1-time">Giờ bắt đầu</label>
              <input
                type="time"
                id="a1-time"
                required
                value={time}
                {...invalid('time')}
                onChange={(e) => change(setTime, e.target.value)}
              />
              <FieldError name="time" message={messages.time} />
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
      {/* Always in the page, so a screen reader announces the result put into it. */}
      <div aria-live="polite">
        {checked && (
          <>
            {checked.available ? (
              <p className="a1-success">Người và phòng đều trống ở giờ đã chọn.</p>
            ) : (
              <Refusal
                items={checked.requested}
                clashes={checked.clashes}
                outsideHours={checked.outsideHours}
              />
            )}
            {checked.items?.length ? (
              <section className="a1-suggestion">
                <h3>{checked.available ? 'Lịch có thể gửi' : 'Gợi ý giờ trống'}</h3>
                {checked.suggestion?.note && <p>{checked.suggestion.note}</p>}
                <Milestones items={checked.items} name={nameList} />
                <button type="button" className="button" disabled={!!pending} onClick={send}>
                  {pending === 'proposal' ? 'Đang gửi…' : 'Gửi đề xuất vào chat'}
                </button>
              </section>
            ) : (
              <p>Chưa có giờ trống để gợi ý. Đổi ngày hoặc giờ rồi kiểm tra lại.</p>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Composer({ thread, ...props }) {
  const catalogue = useApi(getCatalogue);
  // A newer request or offer starts the form again; a refresh without one keeps what was typed.
  const request = thread.messages.findLast((m) => m.kind === 'bookingRequest');
  return (
    <>
      {/* The form names the day it examines. Until it is there, the offer's day is named. */}
      {!catalogue.data?.packages.length && (
        <Heading thread={thread} at={thread.currentProposal?.items[0]?.start} />
      )}
      <AsyncView
        {...catalogue}
        onRetry={catalogue.reload}
        isEmpty={!catalogue.data?.packages.length}
        loadingMessage="Đang tải gói chụp…"
        emptyMessage="Studio chưa có gói chụp nào."
      >
        {catalogue.data && (
          <ProposalForm
            key={request?.messageId + ' ' + thread.currentProposal?.proposalId}
            thread={thread}
            packages={catalogue.data.packages}
            {...props}
          />
        )}
      </AsyncView>
    </>
  );
}

export default function Planner({ thread, templates, ...actions }) {
  const name = makeName(thread.currentProposal?.resourceDetails, actions.lookup);
  const current = thread.currentProposal;
  const composing = !thread.bookingCode && thread.status !== 'Hoàn thành';
  return (
    <section className="a1-planner">
      {composing ? (
        <Composer thread={thread} offers={templates} {...actions} />
      ) : (
        <>
          <Heading thread={thread} at={current?.items[0]?.start} />
          {thread.bookingCode && current && <Milestones items={current.items} name={name} />}
        </>
      )}
    </section>
  );
}
