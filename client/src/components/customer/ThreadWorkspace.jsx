import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { getMyConversation } from '../../api/conversations.js';
import AsyncView from '../AsyncView.jsx';
import Composer from './Composer.jsx';
import MessageItem from './MessageItem.jsx';
import { StatusChip } from './ThreadList.jsx';
import { PROPOSAL_STATUS, threadTitle } from './format.js';
import { isNewer, versionOf } from './freshness.js';

// One thread of /chat?conversationId=… (export: the chat column and the "Cuộc trò chuyện"
// aside of ChatPage.tsx). The page mounts it with key={conversationId}, so a thread never
// shows another one's data and an answer that arrives after the user left is dropped.
// - It loads the thread with one GET, unless the page hands it the answer of the POST that
//   just wrote there (`primed`); that answer is used once and later visits load again.
// - Tải tin mới sends the GET again; there is no polling.
// - Every answer is versioned (accept, freshness.js): an older GET never replaces a newer
//   answer, also one of a send from another thread that the server routed here.
// - A `Hoàn thành` thread stays read only: the box under it is labelled as a message that
//   continues in another conversation, and the server decides which one.

const DONE = 'Hoàn thành';

function Skeleton() {
  return (
    <div className="cu-skeleton" role="status" aria-label="Đang tải cuộc trò chuyện">
      <div className="cu-skeleton-bar" aria-hidden="true" />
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

// A thread that cannot be shown: an ID the contract refuses, another customer's thread,
// or one that does not exist. Nothing of any thread is shown.
export function ThreadProblem({ status, headingRef }) {
  const problem = PROBLEMS[status] ?? PROBLEMS[404];
  return (
    <section className="cu-problem" aria-labelledby="cu-problem-title">
      <h2 id="cu-problem-title" ref={headingRef} tabIndex={-1}>
        {problem.title}
      </h2>
      <p>{problem.text}</p>
      <Link to="/chat" className="cu-button">
        Về danh sách cuộc trò chuyện
      </Link>
    </section>
  );
}

function Info({ conversation }) {
  const { conversationId, status, bookingCode, currentProposal } = conversation;
  const requestHint = bookingCode
    ? 'Cuộc trò chuyện này đã có booking. Yêu cầu mới sẽ vào cuộc trò chuyện chưa có booking của bạn, hoặc một cuộc trò chuyện mới.'
    : status === DONE
      ? 'Cuộc trò chuyện này đã hoàn thành. Yêu cầu mới sẽ vào cuộc trò chuyện đang mở của bạn, hoặc một cuộc trò chuyện mới.'
      : null;
  return (
    <aside className="cu-info" aria-labelledby="cu-info-title">
      <h2 id="cu-info-title" className="cu-label">
        Cuộc trò chuyện
      </h2>
      <dl className="cu-rows">
        <div className="cu-row">
          <dt>Trạng thái</dt>
          <dd>{status}</dd>
        </div>
        <div className="cu-row">
          <dt>Booking</dt>
          <dd>{bookingCode ?? 'Chưa có'}</dd>
        </div>
        <div className="cu-row">
          <dt>Đề xuất hiện tại</dt>
          <dd>
            {currentProposal
              ? (PROPOSAL_STATUS[currentProposal.status] ?? currentProposal.status)
              : 'Chưa có'}
          </dd>
        </div>
      </dl>
      <div className="cu-info-actions">
        <Link
          to={'/yeu-cau?conversationId=' + encodeURIComponent(conversationId)}
          className="cu-button cu-button-block"
          aria-describedby={requestHint ? 'cu-request-hint' : undefined}
        >
          Gửi yêu cầu đặt lịch
        </Link>
        {requestHint && (
          <p id="cu-request-hint" className="cu-hint">
            {requestHint}
          </p>
        )}
        <Link to="/goi" className="cu-button cu-button-outline cu-button-block">
          Xem các gói chụp
        </Link>
      </div>
      <p className="cu-dashed">
        Studio kiểm tra lịch thợ chụp, makeup và phòng trước khi đề xuất giờ. Lịch chỉ được giữ sau
        khi bạn đặt cọc 30% và studio kiểm tra lại lịch.
      </p>
    </aside>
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
}) {
  // The handed-over answer is read once, when the workspace mounts.
  const [initial] = useState(primed);
  const [state, setState] = useState(() =>
    initial
      ? { status: 'ready', conversation: initial, error: null }
      : { status: 'loading', conversation: null, error: null },
  );
  const [pending, setPending] = useState('');
  const [refreshError, setRefreshError] = useState(null);
  const busy = useRef('');
  const alive = useRef(false);
  // The version of what is on screen (freshness.js). Every answer goes through accept():
  // the first GET, Thử lại, Tải tin mới, the answer of a send from this box and the answer
  // of a send from elsewhere that the server put here. An older answer is dropped whatever
  // order the answers arrive in; the newer one is never dropped, also while Tải tin mới
  // or Gửi is out.
  const shown = useRef(initial ? versionOf(initial, 0) : null);
  const headingRef = useRef(null);
  const inputRef = useRef(null);

  const accept = useCallback(
    (conversation, seq) => {
      if (!alive.current || conversation.conversationId !== conversationId) return false;
      const version = versionOf(conversation, seq);
      if (!isNewer(version, shown.current)) return false;
      shown.current = version;
      setState({ status: 'ready', conversation, error: null });
      onLoaded(conversation, seq);
      return true;
    },
    [conversationId, onLoaded],
  );

  const load = useCallback(() => {
    const seq = stamp();
    getMyConversation(conversationId).then(
      ({ conversation }) => accept(conversation, seq),
      (error) => {
        if (!alive.current) return;
        // An answer that arrived meanwhile stays; the failure is told above the messages.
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
    () => registerLive(conversationId, (conversation) => accept(conversation, stamp())),
    [conversationId, registerLive, accept, stamp],
  );

  // Focus once the thread (or its error) is on screen, if the page asked for it.
  useEffect(() => {
    if (state.status === 'loading') return;
    const intent = takeFocus();
    if (!intent) return;
    const target = intent === 'composer' && state.status === 'ready' ? inputRef : headingRef;
    target.current?.focus();
  }, [state.status, takeFocus]);

  // Tải tin mới and Gửi of this box do not run together (one button waits for the other);
  // answers from elsewhere are not held back by them.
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
    run('refresh', async () => {
      const seq = stamp();
      try {
        const { conversation } = await getMyConversation(conversationId);
        accept(conversation, seq);
      } catch (error) {
        if (alive.current) setRefreshError(error);
      }
    });
  }

  const send = (raw) =>
    run('send', async () => {
      const seq = stamp();
      const answer = await onSend(conversationId, raw);
      if (answer) accept(answer, seq);
      return answer;
    });

  const retry = () => {
    setState({ status: 'loading', conversation: null, error: null });
    load();
  };

  if (state.status === 'error' && PROBLEMS[state.error?.status]) {
    return <ThreadProblem status={state.error.status} headingRef={headingRef} />;
  }

  const conversation = state.conversation;
  const done = conversation?.status === DONE;
  const messages = conversation?.messages ?? [];

  return (
    <AsyncView status={state.status} error={state.error} onRetry={retry} loadingView={<Skeleton />}>
      {conversation && (
        <section className="cu-workspace" aria-labelledby="cu-thread-title">
          <div className="cu-thread">
            <div className="cu-thread-head">
              <span className="cu-avatar cu-avatar-lg" aria-hidden="true">
                G
              </span>
              <div className="cu-thread-heading">
                <h2 id="cu-thread-title" ref={headingRef} tabIndex={-1}>
                  {threadTitle(conversation)}
                </h2>
                <div className="cu-chips">
                  <StatusChip status={conversation.status} />
                  {conversation.bookingCode && (
                    <span className="cu-chip">Booking {conversation.bookingCode}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="cu-button cu-button-outline cu-refresh"
                onClick={refresh}
                disabled={Boolean(pending)}
              >
                {pending === 'refresh' ? 'Đang tải…' : 'Tải tin mới'}
              </button>
            </div>

            {refreshError && (
              <div className="cu-inline-error" role="alert">
                <p>{refreshError.message}</p>
                <button
                  type="button"
                  className="cu-button cu-button-outline"
                  onClick={refresh}
                  disabled={Boolean(pending)}
                >
                  Thử lại
                </button>
              </div>
            )}

            <div className="cu-log" role="log" aria-label="Tin nhắn trong cuộc trò chuyện">
              {messages.length ? (
                <ul className="cu-messages">
                  {messages.map((message) => (
                    <MessageItem
                      key={message.messageId}
                      message={message}
                      mine={message.senderId === userId}
                      currentProposal={conversation.currentProposal}
                    />
                  ))}
                </ul>
              ) : (
                <p className="cu-empty">Cuộc trò chuyện chưa có tin nhắn.</p>
              )}
            </div>

            {done && (
              <p className="cu-done-note" id="cu-done-note">
                Cuộc trò chuyện này đã hoàn thành và chỉ để xem lại. Tin bạn gửi dưới đây sẽ vào
                cuộc trò chuyện đang mở của bạn với studio, hoặc một cuộc trò chuyện mới.
              </p>
            )}
            <Composer
              id="cu-thread-text"
              label={done ? 'Nhắn studio để tư vấn tiếp' : 'Tin nhắn'}
              hint={done ? 'Tin này không được thêm vào cuộc trò chuyện đã hoàn thành.' : null}
              value={draft}
              onChange={onDraft}
              onSend={send}
              pending={pending}
              inputRef={inputRef}
            />
          </div>
          <Info conversation={conversation} />
        </section>
      )}
    </AsyncView>
  );
}
