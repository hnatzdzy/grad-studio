import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { answerProposal, getMyConversation } from '../../api/conversations.js';
import AsyncView from '../AsyncView.jsx';
import { keepDialogTabFocus } from '../keepDialogTabFocus.js';
import Composer, { RequestLink } from './Composer.jsx';
import MessageItem from './MessageItem.jsx';
import { DONE, StatusChip, threadHref } from './ThreadList.jsx';
import { dayKey, formatDateTime, formatDay, formatTime, threadTitle } from './format.js';
import { isNewer, versionOf } from './freshness.js';

// One thread of /chat?conversationId=… (export: the chat section of ChatPage.tsx: its
// header, the scrolling messages, the box at the bottom and the Chi tiết drawer). The page
// mounts it with key={conversationId}, so a thread never shows another one's data and an
// answer that arrives after the user left is dropped.
// - Loads the thread with one GET, unless the page hands it the answer of the POST that just
//   wrote there (`primed`); that answer is used once and later visits load again.
// - Tải tin mới sends the GET again (the app is not realtime: no polling, no timer).
// - Every answer goes through accept() and its version (freshness.js): the first GET,
//   Thử lại, Tải tin mới, a send from this box, an answer to a proposal and a send from
//   elsewhere that the server put here. An older answer never replaces a newer one.
// - Đồng ý and Từ chối post proposal-answers for the current pending proposal of a thread
//   with no booking that is not Hoàn thành. Both wait while one is out. A refusal is told on
//   the card; a 404 or 409 (replaced, already answered, booked) reads the thread again, so
//   the card shows the real state. Nothing is added to the thread but the server's answer.
//   Once the outcome is on screen, focus moves to that proposal's card: its heading after a
//   successful answer (the buttons are gone), its alert after a refusal, the thread's heading
//   if the card is not there. Only from the page itself (the document or that card): focus
//   the user moved elsewhere stays. The request lives in this workspace's state, so leaving
//   the thread, the page or the session (each unmounts it) drops it.
// - A Hoàn thành thread is read only. With an open thread in the list (no booking, not
//   Hoàn thành, the first in the API's order) it offers Tiếp tục there; without one, its box
//   sends with the finished thread's ID, so the server applies the contract's branch for a
//   Hoàn thành thread (the open thread, else a new one) and the page moves to the answer.
//   Nothing is ever written into the finished thread.
// - Gửi yêu cầu đặt lịch opens the existing form with this thread's ID, also for a booked
//   thread: the server sends that request to the open thread and the form follows the answer.
// - Booking: only `bookingCode` is known here. Links open the F7 detail, which reads its
//   actual schedule and payments; no amount or booking status is derived from the chat.

const DESKTOP = '(min-width: 80rem)';
const PINNED_SLACK = 48;

function Skeleton() {
  return (
    <div className="cu-skeleton" role="status" aria-label="Đang tải cuộc trò chuyện">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={`cu-skeleton-bubble${i % 2 ? ' is-right' : ''}`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

const PROBLEMS = {
  400: {
    title: 'Đường dẫn cuộc trò chuyện không hợp lệ',
    text: 'Mã cuộc trò chuyện trong đường dẫn bị sai. Bạn chọn lại trong danh sách nhé.',
  },
  403: {
    title: 'Bạn không xem được cuộc trò chuyện này',
    text: 'Cuộc trò chuyện này không thuộc tài khoản của bạn.',
  },
  404: {
    title: 'Không tìm thấy cuộc trò chuyện',
    text: 'Cuộc trò chuyện này không có trong tài khoản của bạn hoặc đường dẫn bị sai.',
  },
};

// The parts of the export's header that every state of the pane has: the way back to the
// list under 80rem and, from 80rem, the button that opens a collapsed list again.
export function PaneLead({ listToggle }) {
  return (
    <>
      <Link to="/chat" className="cu-icon-button cu-pane-back" aria-label="Tất cả cuộc trò chuyện">
        <span aria-hidden="true">←</span>
      </Link>
      {listToggle}
    </>
  );
}

// A thread that cannot be shown: an ID the contract refuses, another customer's thread, or
// one that does not exist. Nothing of any thread is shown.
export function ThreadProblem({ status, headingRef, listToggle }) {
  const problem = PROBLEMS[status] ?? PROBLEMS[404];
  return (
    <section className="cu-pane" aria-labelledby="cu-thread-title">
      <header className="cu-pane-head">
        <PaneLead listToggle={listToggle} />
        <div className="cu-pane-heading">
          <h2 id="cu-thread-title" ref={headingRef} tabIndex={-1}>
            {problem.title}
          </h2>
        </div>
      </header>
      <div className="cu-pane-center">
        <p>{problem.text}</p>
        <Link to="/chat" className="cu-button">
          Về danh sách cuộc trò chuyện
        </Link>
      </div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="cu-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

// What the thread is about: the package of the current proposal, else of the latest request
// that names one. Null when neither does.
function topicOf(conversation, messages) {
  if (conversation.currentProposal?.package) return conversation.currentProposal.package;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const name = messages[i].kind === 'bookingRequest' && messages[i].request?.package;
    if (name) return name;
  }
  return null;
}

function packageIdOf(conversation, messages) {
  if (conversation.currentProposal?.packageId) return conversation.currentProposal.packageId;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const id = messages[i].kind === 'bookingRequest' && messages[i].request?.packageId;
    if (id) return id;
  }
  return null;
}

function requestHref(conversationId, packageId) {
  const query = new URLSearchParams();
  if (packageId) query.set('packageId', packageId);
  query.set('conversationId', conversationId);
  return '/yeu-cau?' + query.toString();
}

const at = (iso) => {
  const day = dayKey(iso);
  return day ? `${day} lúc ${formatTime(iso)}` : formatDateTime(iso);
};

// The Chi tiết drawer (export: the aside opened by Chi tiết). Under 80rem a modal bottom
// sheet (showModal: the page behind is inert, Esc closes); from 80rem a panel over the chat
// pane only (show()), with the covered part of the pane made inert by the workspace so the
// keyboard never reaches what it hides. The close button and Esc close it; focus goes back
// to Chi tiết.
function Details({ open, onClose, conversation, messages, topic, packageId, triggerRef }) {
  const dialog = useRef(null);
  const closeRef = useRef(null);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      if (window.matchMedia(DESKTOP).matches) el.show();
      else el.showModal();
      closeRef.current?.focus();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const trigger = triggerRef.current;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    // A press outside the drawer (the scrim, the sheet's backdrop) closes it, as the
    // export's backdrop does; the keyboard uses the close button or Esc. Chi tiết itself is
    // behind the drawer (inert) while it is open.
    const onPointer = (event) => {
      const el = dialog.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const inside =
        event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom;
      if (!inside) onClose();
    };
    const media = window.matchMedia(DESKTOP);
    const onMedia = () => onClose();
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    media.addEventListener('change', onMedia);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      media.removeEventListener('change', onMedia);
      trigger?.focus();
    };
  }, [open, onClose, triggerRef]);

  const { conversationId, status, bookingCode } = conversation;
  const done = status === DONE;
  const lastRequest = [...messages].reverse().find((m) => m.kind === 'bookingRequest');
  const wanted = lastRequest?.request?.preferredStart;
  const started = messages[0]?.sentAt;

  return (
    <dialog
      ref={dialog}
      id="cu-details"
      className="cu-details"
      aria-labelledby="cu-details-title"
      onKeyDown={keepDialogTabFocus}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="cu-details-head">
        <h2 id="cu-details-title" className="cu-label">
          Chi tiết cuộc trò chuyện
        </h2>
        <button
          ref={closeRef}
          type="button"
          className="cu-icon-button"
          aria-label="Đóng chi tiết"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <dl className="cu-rows cu-details-rows">
        <Row label="Trạng thái">
          <StatusChip status={status} compact />
        </Row>
        {topic && <Row label="Đang hỏi về">{topic}</Row>}
        {wanted && <Row label="Mong muốn">{`${formatDay(wanted)} lúc ${formatTime(wanted)}`}</Row>}
        {started && <Row label="Bắt đầu">{at(started)}</Row>}
      </dl>
      {bookingCode ? (
        <div className="cu-details-booking">
          <p className="cu-details-booking-title">Booking {bookingCode}</p>
          <p className="cu-muted">Studio đã tạo booking này từ lịch bạn đồng ý.</p>
          <Link className="cu-button cu-button-outline" to={`/lich-chup/${bookingCode}`}>
            Xem chi tiết booking
          </Link>
        </div>
      ) : (
        <p className="cu-dashed cu-details-gap cu-justify">
          Chưa có booking. Booking chỉ được tạo sau khi bạn đồng ý đề xuất và studio kiểm tra lại
          thợ chụp, makeup, phòng.
        </p>
      )}
      <div className="cu-details-actions">
        {!done && (
          <Link to={requestHref(conversationId, packageId)} className="cu-button">
            Gửi yêu cầu đặt lịch
          </Link>
        )}
        <Link
          to={packageId ? '/goi/' + encodeURIComponent(packageId) : '/goi'}
          className="cu-button cu-button-outline"
        >
          {packageId ? 'Xem gói này' : 'Xem các gói chụp'}
        </Link>
      </div>
      <p className="cu-muted cu-details-gap cu-justify">
        Đồng ý đề xuất là thống nhất giờ, chưa phải booking. Lịch chỉ được giữ khi bạn cọc 30% thành
        công và studio kiểm tra lại thợ chụp, makeup, phòng.
      </p>
    </dialog>
  );
}

export default function ThreadWorkspace({
  conversationId,
  userId,
  primed,
  draft,
  onDraft,
  onSend,
  onLoaded,
  registerLive,
  takeFocus,
  stamp,
  notice,
  noticeRef,
  listToggle,
  continueTo,
}) {
  // The handed-over answer is read once, when the workspace mounts. One handed over by
  // another page has no version on this page's counter: it counts as written just now.
  const [initial] = useState(() =>
    primed
      ? {
          conversation: primed.conversation,
          version: primed.version ?? versionOf('write', stamp(), stamp()),
        }
      : null,
  );
  const [state, setState] = useState(() =>
    initial
      ? { status: 'ready', conversation: initial.conversation, error: null }
      : { status: 'loading', conversation: null, error: null },
  );
  const [pending, setPending] = useState('');
  const [refreshError, setRefreshError] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  // { proposalId, target: 'title' | 'error' }: set in the same update as the outcome it
  // follows, so the effect below runs after that DOM commit.
  const [answerFocus, setAnswerFocus] = useState(null);
  const busy = useRef('');
  const alive = useRef(false);
  // The version of what is on screen, and the start of the latest load: only that load may
  // turn the pane into an error.
  const shown = useRef(initial ? initial.version : null);
  const latestLoad = useRef(0);
  const headingRef = useRef(null);
  const inputRef = useRef(null);
  const logRef = useRef(null);
  const listRef = useRef(null);
  const paneRef = useRef(null);
  const detailsButton = useRef(null);
  // Whether the view follows the newest message: true when the thread opens and after the
  // user's own send or answer; false once the user scrolls up to read.
  const pinned = useRef(true);

  const accept = useCallback(
    (conversation, version) => {
      if (!alive.current || conversation?.conversationId !== conversationId) return false;
      if (!isNewer(version, shown.current)) return false;
      shown.current = version;
      setState({ status: 'ready', conversation, error: null });
      setRefreshError(null);
      onLoaded(conversation, version);
      return true;
    },
    [conversationId, onLoaded],
  );

  const load = useCallback(() => {
    const from = stamp();
    latestLoad.current = from;
    return getMyConversation(conversationId).then(
      ({ conversation }) => accept(conversation, versionOf('read', from, stamp())),
      (error) => {
        if (!alive.current || latestLoad.current !== from) return;
        // What is on screen stays; the failure is told above the messages.
        if (shown.current) setRefreshError(error);
        else setState({ status: 'error', conversation: null, error });
      },
    );
  }, [conversationId, accept, stamp]);

  useEffect(() => {
    alive.current = true;
    if (!initial) load();
    return () => {
      alive.current = false;
    };
  }, [initial, load]);

  // A message sent from another place of the page that the server put in this thread.
  useEffect(
    () => registerLive(conversationId, (conversation, version) => accept(conversation, version)),
    [conversationId, registerLive, accept],
  );

  // Scrolling. From 80rem the messages scroll inside the pane; below it the page scrolls and
  // the box sticks to the bottom, as in the export.
  const scrollToEnd = useCallback(() => {
    const log = logRef.current;
    const pane = paneRef.current;
    if (!log || !pane) return;
    if (window.matchMedia(DESKTOP).matches) {
      log.scrollTop = log.scrollHeight;
    } else {
      const bottom = pane.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      window.scrollTo({ top: Math.max(0, bottom) });
    }
  }, []);

  const ready = state.status === 'ready';
  useEffect(() => {
    if (!ready) return undefined;
    const log = logRef.current;
    const pane = paneRef.current;
    const update = () => {
      if (window.matchMedia(DESKTOP).matches) {
        pinned.current = log.scrollHeight - log.scrollTop - log.clientHeight < PINNED_SLACK;
      } else {
        pinned.current = pane.getBoundingClientRect().bottom - window.innerHeight < PINNED_SLACK;
      }
    };
    // Content that changes size (a new message, a font that loads, a card that wraps) keeps
    // the newest message in view only while the user follows it; someone reading older
    // messages stays where they are (overflow-anchor keeps the visible line in place).
    const resize = new ResizeObserver(() => {
      if (pinned.current) scrollToEnd();
    });
    if (listRef.current) resize.observe(listRef.current);
    log.addEventListener('scroll', update, { passive: true });
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      resize.disconnect();
      log.removeEventListener('scroll', update);
      window.removeEventListener('scroll', update);
    };
  }, [ready, scrollToEnd]);

  // Opening the thread shows its newest message.
  useLayoutEffect(() => {
    if (!ready) return;
    pinned.current = true;
    scrollToEnd();
  }, [ready, scrollToEnd]);

  // Focus once the thread (or its error) is on screen, if the page asked for it.
  useEffect(() => {
    if (state.status === 'loading') return;
    const intent = takeFocus();
    if (!intent) return;
    if (intent === 'notice') noticeRef?.current?.focus({ preventScroll: true });
    else if (intent === 'composer' && inputRef.current)
      inputRef.current.focus({ preventScroll: true });
    else headingRef.current?.focus({ preventScroll: true });
  }, [state.status, takeFocus, noticeRef]);

  useEffect(() => {
    if (!answerFocus) return;
    const pane = paneRef.current;
    if (!pane) return;
    const card = [...pane.querySelectorAll('article[data-proposal-id]')].find(
      (el) => el.dataset.proposalId === answerFocus.proposalId,
    );
    const active = document.activeElement;
    const free =
      !active ||
      active === document.body ||
      active === document.documentElement ||
      Boolean(card?.contains(active));
    if (!free) return;
    const target =
      (answerFocus.target === 'error' && card?.querySelector('.cu-card-error')) ||
      card?.querySelector('.cu-card-title') ||
      headingRef.current;
    if (!target) return;
    // The sticky header and box of the pane would cover a target scrolled only to the edge
    // (browser focus scrolling ignores them): bring it to the middle of its scroller.
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
  }, [answerFocus]);

  // Tải tin mới, Gửi and an answer to a proposal do not run together (each waits for the
  // other); answers from elsewhere are not held back by them.
  async function run(name, action) {
    if (busy.current) return null;
    busy.current = name;
    setPending(name);
    try {
      return await action();
    } finally {
      busy.current = '';
      if (alive.current) setPending('');
    }
  }

  function refresh() {
    setRefreshError(null);
    run('refresh', () => load());
  }

  const send = (raw) =>
    run('send', async () => {
      const result = await onSend(conversationId, raw);
      if (result && accept(result.conversation, result.version)) {
        pinned.current = true;
      }
      return result;
    });

  const respond = (proposalId, decision) =>
    run('answer', async () => {
      setAnswer({ proposalId, pending: decision, error: null });
      const from = stamp();
      try {
        const { conversation } = await answerProposal(conversationId, proposalId, decision);
        if (!alive.current) return;
        pinned.current = true;
        accept(conversation, versionOf('write', from, stamp()));
        setAnswer(null);
        setAnswerFocus({ proposalId, target: 'title' });
      } catch (error) {
        if (!alive.current) return;
        setAnswer({ proposalId, pending: null, error: error.message });
        // The proposal was replaced, answered or the thread was booked meanwhile: read the
        // thread so the card shows what the server has now.
        if (error.status === 409 || error.status === 404) await load();
        if (alive.current) setAnswerFocus({ proposalId, target: 'error' });
      }
    });

  const retry = () => {
    setState({ status: 'loading', conversation: null, error: null });
    load();
  };

  const closeDetails = useCallback(() => setDetailsOpen(false), []);

  if (state.status === 'error' && PROBLEMS[state.error?.status]) {
    return (
      <ThreadProblem status={state.error.status} headingRef={headingRef} listToggle={listToggle} />
    );
  }

  if (state.status !== 'ready') {
    return (
      <section className="cu-pane" aria-label="Cuộc trò chuyện">
        <header className="cu-pane-head">
          <PaneLead listToggle={listToggle} />
        </header>
        <div className="cu-pane-center">
          <AsyncView
            status={state.status}
            error={state.error}
            onRetry={retry}
            loadingView={<Skeleton />}
          />
        </div>
      </section>
    );
  }

  const conversation = state.conversation;
  const messages = Array.isArray(conversation.messages) ? conversation.messages : [];
  const done = conversation.status === DONE;
  const booked = Boolean(conversation.bookingCode);
  const answerable = !done && !booked;
  const current = conversation.currentProposal;
  const topic = topicOf(conversation, messages);
  const packageId = packageIdOf(conversation, messages);
  const desktopDetails = detailsOpen && window.matchMedia(DESKTOP).matches;

  // The answer that accepted the current proposal, while no booking exists yet.
  const agreedId =
    current?.status === 'accepted' && !booked
      ? [...messages]
          .reverse()
          .find((m) => m.kind === 'proposalAnswer' && m.proposalId === current.proposalId)
          ?.messageId
      : null;

  return (
    <section ref={paneRef} className="cu-pane" aria-labelledby="cu-thread-title">
      <div className="cu-pane-body" inert={desktopDetails}>
        <header className="cu-pane-head">
          <PaneLead listToggle={listToggle} />
          <span className="cu-avatar cu-pane-avatar" aria-hidden="true">
            G
          </span>
          <div className="cu-pane-heading">
            <h2 id="cu-thread-title" ref={headingRef} tabIndex={-1}>
              {threadTitle(conversation)}
            </h2>
            <p>
              {booked ? (
                <>
                  Booking:{' '}
                  <Link to={`/lich-chup/${conversation.bookingCode}`}>
                    {conversation.bookingCode}
                  </Link>
                </>
              ) : (
                'Studio GradStudio'
              )}
            </p>
          </div>
          <span className="cu-pane-status">
            <StatusChip status={conversation.status} />
          </span>
          <button
            type="button"
            className="cu-button cu-button-outline cu-button-compact cu-refresh"
            onClick={refresh}
            disabled={Boolean(pending)}
            aria-label={pending === 'refresh' ? 'Đang tải tin mới' : 'Tải tin mới'}
          >
            <span aria-hidden="true" className="cu-refresh-icon">
              ↻
            </span>
            <span className="cu-refresh-text" aria-hidden="true">
              {pending === 'refresh' ? 'Đang tải…' : 'Tải tin mới'}
            </span>
          </button>
          <button
            ref={detailsButton}
            type="button"
            className="cu-button cu-button-outline cu-button-compact"
            aria-expanded={detailsOpen}
            aria-controls="cu-details"
            onClick={() => setDetailsOpen((o) => !o)}
          >
            Chi tiết
          </button>
        </header>

        <p ref={noticeRef} className="cu-notice" role="status" tabIndex={-1}>
          {notice}
        </p>
        {refreshError && (
          <div className="cu-inline-error" role="alert">
            <p>{refreshError.message}</p>
            <button
              type="button"
              className="cu-button cu-button-outline cu-button-compact"
              onClick={refresh}
              disabled={Boolean(pending)}
            >
              Thử lại
            </button>
          </div>
        )}

        <div
          ref={logRef}
          className="cu-log"
          role="log"
          aria-label="Tin nhắn trong cuộc trò chuyện"
          tabIndex={0}
        >
          <div className="cu-log-top">
            {topic && (
              <p className="cu-topic">
                Đang hỏi về: <strong>{topic}</strong>
              </p>
            )}
            <span className="cu-log-status">
              <StatusChip status={conversation.status} />
            </span>
          </div>
          {messages.length ? (
            <ul ref={listRef} className="cu-messages">
              {messages.map((message, i) => {
                const prev = messages[i - 1];
                const mine = message.senderId === userId;
                const newDay = !prev || dayKey(prev.sentAt) !== dayKey(message.sentAt);
                const showAuthor = !mine && (newDay || !prev || prev.senderId === userId);
                return (
                  <Fragment key={message.messageId}>
                    {newDay && dayKey(message.sentAt) && (
                      <li className="cu-day">
                        <span>{formatDay(message.sentAt)}</span>
                      </li>
                    )}
                    <MessageItem
                      message={message}
                      mine={mine}
                      showAuthor={showAuthor}
                      currentProposal={current}
                      answerable={answerable}
                      answer={answer?.proposalId === message.proposalId ? answer : null}
                      onAnswer={respond}
                      agreedNote={message.messageId === agreedId}
                    />
                  </Fragment>
                );
              })}
            </ul>
          ) : (
            <p ref={listRef} className="cu-empty">
              Cuộc trò chuyện chưa có tin nhắn.
            </p>
          )}
        </div>

        {done && continueTo ? (
          <div className="cu-readonly-foot">
            <p className="cu-readonly-title">Cuộc trò chuyện đã hoàn thành, chỉ xem lại.</p>
            <p className="cu-muted">
              Muốn hỏi thêm hoặc đặt buổi chụp mới, bạn tiếp tục ở cuộc trò chuyện đang mở.
            </p>
            <div className="cu-readonly-actions">
              <Link to={threadHref(continueTo.conversationId)} className="cu-button">
                Tiếp tục: {threadTitle(continueTo)}
              </Link>
              <Link to={requestHref(conversationId, null)} className="cu-button cu-button-outline">
                Gửi yêu cầu đặt lịch
              </Link>
            </div>
          </div>
        ) : (
          <>
            {done && (
              <div className="cu-readonly-note">
                <p className="cu-readonly-title">Cuộc trò chuyện đã hoàn thành, chỉ xem lại.</p>
                <p className="cu-muted" id="cu-done-hint">
                  Tin bạn gửi dưới đây vào cuộc trò chuyện đang mở của bạn, hoặc một cuộc trò chuyện
                  mới. Cuộc này không thay đổi.
                </p>
              </div>
            )}
            <Composer
              id="cu-thread-text"
              label={done ? 'Nhắn studio để tư vấn tiếp' : undefined}
              value={draft}
              onChange={onDraft}
              onSend={send}
              pending={pending}
              inputRef={inputRef}
              footer={<RequestLink to={requestHref(conversationId, done ? null : packageId)} />}
            />
          </>
        )}
      </div>

      {detailsOpen && desktopDetails && <div className="cu-scrim" aria-hidden="true" />}
      <Details
        open={detailsOpen}
        onClose={closeDetails}
        conversation={conversation}
        messages={messages}
        topic={topic}
        packageId={packageId}
        triggerRef={detailsButton}
      />
    </section>
  );
}
