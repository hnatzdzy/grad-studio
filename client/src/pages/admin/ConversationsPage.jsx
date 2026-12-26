import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import { useApi } from '../../api/useApi.js';
import { getConversation, getResources, listConversations, reply } from '../../api/studio.js';
import { formatDateTime } from '../../components/customer/format.js';
import BookingPanel from './BookingPanel.jsx';
import Planner, { Milestones } from './Planner.jsx';
import { lookupFrom, makeName } from './resourceNames.js';
import './conversations.css';

const initial = (name) => name.trim().split(/\s+/).at(-1)?.[0];
const prettyDate = (iso) =>
  new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(iso));
const decisions = {
  pending: 'Đang chờ khách trả lời',
  accepted: 'Khách đã đồng ý',
  declined: 'Khách đã từ chối',
  invalidated: 'Đề xuất đã vô hiệu',
};

function inboxSubtitle(thread) {
  return thread.bookingCode ?? thread.currentProposal?.package ?? '';
}

function inboxRowKey(thread) {
  return JSON.stringify([thread.customerName, inboxSubtitle(thread), thread.status]);
}

function Inbox({ threads, selected, onSelect, open, onToggle }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const shown = threads.filter(
    (t) =>
      (!filter || t.status === filter) &&
      t.customerName.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi').trim()),
  );
  // Add the unique code only when the visible labels would otherwise match.
  const rowCounts = new Map();
  for (const thread of shown) {
    const key = inboxRowKey(thread);
    rowCounts.set(key, (rowCounts.get(key) ?? 0) + 1);
  }
  return (
    <aside className={'a1-inbox' + (open ? ' is-open' : '')}>
      <button
        type="button"
        className="button button-secondary a1-toggle"
        aria-expanded={open}
        aria-controls="a1-list"
        onClick={onToggle}
      >
        <span aria-hidden="true">▤</span> {open ? 'Đóng danh sách' : 'Chọn hội thoại'}
      </button>
      <div id="a1-list">
        <p className="a1-label">Hội thoại</p>
        <h2>Khách đang chờ</h2>
        <div className="field">
          <label htmlFor="a1-search">Tìm khách hàng</label>
          <input
            id="a1-search"
            placeholder="Tìm khách hàng…"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="a1-filters" role="group" aria-label="Lọc theo trạng thái">
          {['', 'Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành'].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value || 'Tất cả'}{' '}
              <span>
                {value ? threads.filter((t) => t.status === value).length : threads.length}
              </span>
            </button>
          ))}
        </div>
        <ul className="a1-thread-list">
          {shown.map((t) => {
            const code =
              rowCounts.get(inboxRowKey(t)) > 1 ? 'Mã hội thoại: ' + t.conversationId : '';
            const label = [t.customerName, t.status, t.bookingCode, code].filter(Boolean).join(' ');
            return (
              <li key={t.conversationId}>
                <button
                  type="button"
                  aria-label={label}
                  aria-current={selected === t.conversationId ? 'true' : undefined}
                  onClick={() => onSelect(t.conversationId)}
                >
                  <span className="a1-avatar" aria-hidden="true">
                    {initial(t.customerName)}
                  </span>
                  <span className="a1-row-copy">
                    <strong>{t.customerName}</strong>
                    <small>{inboxSubtitle(t)}</small>
                    <span className="a1-badge" data-state={t.status}>
                      {t.status}
                    </span>
                    {code && <small className="a1-thread-code">{code}</small>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!shown.length && <p>Không tìm thấy hội thoại phù hợp.</p>}
      </div>
    </aside>
  );
}

function CustomerRequest({ request, text }) {
  const { shootType, preferredStart, headcount, extras } = request;
  return (
    <div className="a1-request">
      <strong className="a1-label">Yêu cầu của khách</strong>
      <dl>
        <div>
          <dt>Gói chụp</dt>
          <dd>{request.package ?? 'Chưa chọn gói'}</dd>
        </div>
        <div>
          <dt>Loại chụp</dt>
          <dd>{shootType}</dd>
        </div>
        <div>
          <dt>Ngày giờ mong muốn</dt>
          <dd>
            <time dateTime={preferredStart}>{formatDateTime(preferredStart)}</time>
          </dd>
        </div>
        {Number.isInteger(headcount) && (
          <div>
            <dt>Số người</dt>
            <dd>{headcount}</dd>
          </div>
        )}
        <div>
          <dt>Dịch vụ thêm</dt>
          <dd>{extras?.length ? extras.join(', ') : 'Không'}</dd>
        </div>
      </dl>
      {text && <p>{text}</p>}
    </div>
  );
}

function Chat({ thread, onRefresh, run, pending, apply, lookup, historyRef }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const lastMessage = thread.messages.at(-1)?.messageId;
  useEffect(() => {
    const history = historyRef.current;
    if (history) history.scrollTop = history.scrollHeight;
  }, [historyRef, lastMessage]);
  async function submit(e) {
    e.preventDefault();
    if (!text.trim() || text.trim().length > 2000) {
      setError('Nhập tin nhắn từ 1 đến 2000 ký tự.');
      return;
    }
    await run('message', async () => {
      setError('');
      try {
        const { conversation } = await reply(thread.conversationId, text.trim());
        apply(conversation);
        setText('');
      } catch (err) {
        setError(err.fields?.text ?? err.message);
      }
    });
  }
  return (
    <section className="a1-chat">
      <div className="a1-chat-head">
        <span className="a1-avatar" aria-hidden="true">
          {initial(thread.customerName)}
        </span>
        <div>
          <h2>{thread.customerName}</h2>
          <small>Mã hội thoại: {thread.conversationId}</small>
        </div>
        <button
          type="button"
          className="a1-link"
          aria-label="Cập nhật phản hồi"
          title="Cập nhật phản hồi"
          disabled={!!pending}
          onClick={onRefresh}
        >
          ↻
        </button>
        <div className="a1-chat-tags">
          {thread.currentProposal && (
            <span className="a1-package">Đang hỏi về: {thread.currentProposal.package}</span>
          )}
          <span className="a1-badge" data-state={thread.status}>
            {thread.status}
          </span>
        </div>
      </div>
      <div
        ref={historyRef}
        role="log"
        className="a1-history"
        aria-label="Nội dung hội thoại"
        tabIndex="0"
      >
        {thread.messages.map((m, i) => (
          <Fragment key={m.messageId}>
            {m.sentAt.slice(0, 10) !== thread.messages[i - 1]?.sentAt.slice(0, 10) && (
              <time className="a1-date" dateTime={m.sentAt.slice(0, 10)}>
                {prettyDate(m.sentAt)}
              </time>
            )}
            {m.kind === 'proposal' && m.text && (
              <div className="a1-outgoing">
                <div className="a1-bubble">{m.text}</div>
              </div>
            )}
            <div className={m.senderId === thread.customerId ? 'a1-incoming' : 'a1-outgoing'}>
              {m.kind === 'proposal' ? (
                <div className="a1-proposal">
                  <div className="a1-proposal-head">
                    <span className="a1-label">Đề xuất lịch</span>
                    {m.invalidationReason ? (
                      <span className="a1-badge" data-state="invalidated">
                        {decisions.invalidated}
                      </span>
                    ) : m.proposalId === thread.currentProposal?.proposalId ? (
                      <span className="a1-badge" data-state={thread.currentProposal.status}>
                        {decisions[thread.currentProposal.status]}
                      </span>
                    ) : (
                      <span className="a1-badge">Đề xuất đã được thay thế</span>
                    )}
                  </div>
                  {m.invalidationReason && <p>{m.invalidationReason}</p>}
                  {m.items.length > 0 && <strong>{prettyDate(m.items[0].start)}</strong>}
                  <Milestones items={m.items} name={makeName(m.resourceDetails, lookup)} />
                </div>
              ) : m.kind === 'bookingRequest' && m.request ? (
                <CustomerRequest request={m.request} text={m.text} />
              ) : (
                <div className="a1-bubble">{m.text}</div>
              )}
              <small>
                <span className="a1-sr">
                  {m.senderId === thread.customerId ? thread.customerName : 'Studio'}{' '}
                </span>
                <time dateTime={m.sentAt}>{m.sentAt.slice(11, 16)}</time>
              </small>
            </div>
          </Fragment>
        ))}
        {!thread.messages.length && <p>Hội thoại chưa có tin nhắn.</p>}
      </div>

      {thread.status !== 'Hoàn thành' && (
        <form className="a1-reply" onSubmit={submit} noValidate>
          <label htmlFor="a1-message">Trả lời khách</label>
          <div>
            <textarea
              id="a1-message"
              rows="1"
              placeholder="Nhập tin nhắn…"
              aria-describedby={error ? 'a1-message-error' : undefined}
              value={text}
              disabled={!!pending}
              onChange={(e) => {
                setText(e.target.value);
                setError('');
              }}
            />
            <button className="button" disabled={!!pending}>
              {pending === 'message' ? 'Đang gửi…' : 'Gửi'}
            </button>
          </div>
          {error && (
            <p id="a1-message-error" className="field-error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function Workspace({ loaded, templates, resources, onChange, onRefresh }) {
  const [thread, setThread] = useState(loaded);
  const [view, setView] = useState('chat');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const historyRef = useRef(null);
  const bookingLinkRef = useRef(null);
  const focusAfterSuccess = useRef(null);
  const focusAfterRefresh = useRef(null);
  const waitingAtAction = useRef(false);
  useEffect(() => {
    const target = focusAfterSuccess.current?.current;
    if (!pending && target?.getClientRects().length) {
      focusAfterSuccess.current = null;
      target.focus();
    }
  }, [pending, thread, view]);
  useEffect(() => {
    if (pending || !focusAfterRefresh.current) return;
    // Disabling the controls dropped the focus to body; give it back unless the user moved it.
    if (document.activeElement === document.body) focusAfterRefresh.current.focus();
    focusAfterRefresh.current = null;
  }, [pending]);
  function apply(next) {
    setThread(next);
    onChange(next);
  }
  async function run(name, action) {
    if (busy.current) return;
    const initiator = document.activeElement;
    waitingAtAction.current = name === 'proposal' || name === 'booking';
    function movedFocus(event) {
      // Disabling the submit button can drop focus to body without user navigation.
      if (event.target !== document.body && event.target !== initiator)
        waitingAtAction.current = false;
    }
    document.addEventListener('focusin', movedFocus);
    busy.current = true;
    setPending(name);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      document.removeEventListener('focusin', movedFocus);
      busy.current = false;
      setPending('');
    }
  }
  const lookup = lookupFrom(resources);
  // With the chat and the schedule on two tabs, a sent offer shows where it went.
  function sent() {
    focusAfterSuccess.current = waitingAtAction.current ? historyRef : null;
    if (!window.matchMedia('(max-width: 47.99rem)').matches) return;
    setView('chat');
    setNotice('Đã gửi đề xuất vào chat.');
  }
  function booked() {
    focusAfterSuccess.current = waitingAtAction.current ? bookingLinkRef : null;
    setView('booking');
  }
  const actions = { thread, pending, run, apply, lookup, resources, onSent: sent };
  function refresh() {
    focusAfterRefresh.current = document.activeElement;
    run('refresh', async () => apply(await onRefresh(thread.conversationId)));
  }
  return (
    <div className={'a1-workspace a1-view-' + view}>
      <nav className="a1-tabs" aria-label="Phần hội thoại">
        {Object.entries({ chat: 'Chat', schedule: 'Lịch', booking: 'Booking' }).map(
          ([value, label]) => (
            <button
              type="button"
              aria-pressed={view === value}
              key={value}
              onClick={() => {
                setView(value);
                setNotice('');
              }}
            >
              {label}
            </button>
          ),
        )}
      </nav>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <p role="status" className="a1-notice">
        {notice}
      </p>
      <div className="a1-center">
        <Chat {...actions} onRefresh={refresh} historyRef={historyRef} />
        <BookingPanel {...actions} onBooked={booked} bookingLinkRef={bookingLinkRef} />
      </div>
      <Planner {...actions} templates={templates} />
    </div>
  );
}

function Detail({ id, ...props }) {
  const load = useCallback(() => getConversation(id), [id]);
  const state = useApi(load);
  return (
    <AsyncView
      {...state}
      onRetry={state.reload}
      isEmpty={!state.data?.conversation}
      emptyMessage="Hội thoại chưa có nội dung."
    >
      {state.data && <Workspace loaded={state.data.conversation} {...props} />}
    </AsyncView>
  );
}

function Desk({ data }) {
  const [params, setParams] = useSearchParams();
  const [changes, setChanges] = useState({});
  const [open, setOpen] = useState(false);
  // Read once for each load of the screen: it names resources and lists the staff to assign.
  const resources = useApi(getResources);
  // The rows of the last ↻, with the changes made here before it: those are already in the rows.
  const [inbox, setInbox] = useState({ rows: data.conversations, seen: {} });
  const latestRefresh = useRef(null);
  const threads = inbox.rows.map((t) => {
    const change = changes[t.conversationId];
    return change && change !== inbox.seen[t.conversationId] ? change : t;
  });
  const [defaultId] = useState(
    () =>
      (
        data.conversations.find((t) => !t.bookingCode && t.currentProposal?.status === 'pending') ??
        data.conversations[0]
      ).conversationId,
  );
  const selected = params.get('conversationId') ?? defaultId;
  // An unsent schedule starts from the people of these offers, so ↻ does not replace or reorder them.
  const templates = data.conversations
    .map((t) => (changes[t.conversationId] ?? t).currentProposal)
    .filter((t) => t?.items.length);
  // Both reads succeed or nothing on the screen changes.
  async function refresh(id) {
    const ticket = {};
    latestRefresh.current = ticket;
    const seen = changes;
    const [{ conversations }, { conversation }] = await Promise.all([
      listConversations(),
      getConversation(id),
    ]);
    if (latestRefresh.current === ticket) setInbox({ rows: conversations, seen });
    return conversation;
  }
  return (
    <div className="a1-desk">
      <Inbox
        threads={threads}
        selected={selected}
        open={open}
        onToggle={() => setOpen(!open)}
        onSelect={(id) => {
          setParams({ conversationId: id });
          setOpen(false);
        }}
      />
      <Detail
        key={selected}
        id={selected}
        templates={templates}
        resources={resources}
        onRefresh={refresh}
        onChange={(next) => setChanges((prev) => ({ ...prev, [next.conversationId]: next }))}
      />
    </div>
  );
}

export default function ConversationsPage() {
  const state = useApi(listConversations);
  return (
    <section className="a1">
      <h1>Hội thoại &amp; xếp lịch</h1>
      <AsyncView
        {...state}
        onRetry={state.reload}
        isEmpty={!state.data?.conversations.length}
        emptyMessage="Chưa có hội thoại nào."
      >
        {!!state.data?.conversations.length && <Desk data={state.data} />}
      </AsyncView>
    </section>
  );
}
