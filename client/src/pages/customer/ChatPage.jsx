import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { listMyConversations, sendText, summaryOf } from '../../api/conversations.js';
import { useApi } from '../../api/useApi.js';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../../components/AsyncView.jsx';
import Composer from '../../components/customer/Composer.jsx';
import ThreadList, { DONE, threadHref } from '../../components/customer/ThreadList.jsx';
import ThreadWorkspace, {
  PaneLead,
  ThreadProblem,
} from '../../components/customer/ThreadWorkspace.jsx';
import { dropHandoff, handOff, peekHandoff } from '../../components/customer/chatHandoff.js';
import { validConversationId } from '../../components/customer/format.js';
import { isNewer, versionOf } from '../../components/customer/freshness.js';
import { useViewToken } from '../../components/customer/useViewToken.js';
import '../../components/customer/customer.css';

// K5, F3 and the customer side of F6: the chat with the studio, after ChatPage.tsx of the
// approved export (list on the left that can be collapsed, a wide chat on the right, Chi
// tiết as a drawer, and two screens on a phone). Data comes from the API only:
// - /chat: the list and, beside it from 80rem, the box "Nhắn studio". That box sends a
//   text without conversationId, so the server picks the thread (docs/api/
//   conversations-customer.md, *Which thread a message goes to*); the screen then moves to
//   the thread of the answer. Under 80rem /chat is the list; "+ Mới" opens the box as its
//   own screen (history state, so Back returns to the list; the link sets replace={false},
//   since React Router replaces the entry when a link points at the current URL). The
//   export's ?moi, ?goi, ?hoi-thoai and ?state are not used.
// - /chat?conversationId=<id>: that thread. An empty value counts as no thread; an ID the
//   contract refuses sends no request. Only the ID goes into the API path.
// - Under 80rem the list and the pane are two screens (the pane has ← back to the list);
//   from 80rem they sit side by side. The export splits at 1024 px; the app's breakpoints
//   are 48rem and 80rem (AGENTS.md §5), and 80rem matches the export at 360, 768 and 1280.
// - GET /api/conversations once; each thread is loaded by its workspace. The list is kept
//   up to date from the answers of the page's own GETs and POSTs, without a new list GET.
// - Drafts are kept per thread (and one for "Nhắn studio") while the page is open. The
//   whole screen is keyed by the session (the auth context's user object), so signing in
//   again, even as the same person, starts with no draft, list patch or notice.
// - An answer acts on the screen only where it was sent from (useViewToken): if the user
//   moved to another thread, went Back, left the page or signed out meanwhile, it never
//   moves the URL, writes a notice or hands data over. While the page is still open it
//   updates the list, the draft it was sent from and the thread it landed in (versioned,
//   freshness.js). The server has the message either way; opening a thread reads it.

const NEW = 'new';
const NO_PATCH = { order: [], byId: {} };
const DESKTOP = '(min-width: 80rem)';

const SUGGESTIONS = [
  'Gói này còn lịch cuối tuần không ạ?',
  'Gói có kèm makeup không ạ?',
  'Mình muốn xem thêm ảnh mẫu của gói.',
];

// What is left of a draft once `sent` has gone out: what the user typed meanwhile.
function remainder(current, sent) {
  if (current === sent) return '';
  if (current.startsWith(sent)) return current.slice(sent.length).replace(/^\s+/, '');
  return current;
}

// The status line once the server put a text in another thread than the one on screen.
// isNew: the thread was not in the list before (null when the list was not loaded).
function movedNotice(fromThread, isNew) {
  if (fromThread) {
    const where =
      isNew === true
        ? 'studio mở một cuộc trò chuyện mới cho tin này'
        : isNew === false
          ? 'tin này được đưa vào cuộc trò chuyện bạn đang có với studio'
          : 'tin này được đưa vào cuộc trò chuyện dưới đây';
    return `Đã gửi. Cuộc trò chuyện trước đã hoàn thành, nên ${where}.`;
  }
  if (isNew === true) return 'Đã gửi. Studio mở một cuộc trò chuyện mới cho tin nhắn của bạn.';
  if (isNew === false)
    return 'Đã gửi. Tin nhắn được đưa vào cuộc trò chuyện bạn đang có với studio.';
  return 'Đã gửi. Đây là cuộc trò chuyện nhận tin nhắn của bạn.';
}

function ListSkeleton() {
  return (
    <div className="cu-list-skeleton" role="status" aria-label="Đang tải danh sách cuộc trò chuyện">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="cu-skeleton-row" aria-hidden="true" />
      ))}
    </div>
  );
}

// One number per session object, for the key of the screen.
const sessionIds = new WeakMap();
let lastSession = 0;
function sessionKey(user) {
  if (!user) return 'none';
  if (!sessionIds.has(user)) sessionIds.set(user, ++lastSession);
  return String(sessionIds.get(user));
}

export default function ChatPage() {
  const { user } = useAuth();
  return <ChatScreen key={sessionKey(user)} />;
}

function ChatScreen() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const raw = params.get('conversationId');
  const selectedId = raw ? raw : null;
  const composing = !selectedId && location.state?.compose === true;

  const list = useApi(listMyConversations);
  const [patch, setPatch] = useState(NO_PATCH);
  const [drafts, setDrafts] = useState({});
  const [notice, setNotice] = useState(() => {
    const handed = selectedId && peekHandoff(user, selectedId);
    return handed?.notice ? { id: selectedId, text: handed.notice } : null;
  });
  const [newPending, setNewPending] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  // Where focus goes after the next change of view: 'notice', 'list', 'heading' (a thread
  // picked in the list) or 'composer' (the thread the server moved a message to). A ref,
  // read and cleared only in effects.
  const focusIntent = useRef(notice ? 'notice' : null);

  const live = useRef(null);
  const seq = useRef(0);
  const page = useViewToken('page');
  const view = useViewToken(location.key);
  const newBusy = useRef(false);
  const noticeRef = useRef(null);
  const listHeadingRef = useRef(null);
  const newInputRef = useRef(null);
  const collapseRef = useRef(null);
  const expandRef = useRef(null);
  const toggled = useRef(false);

  const threads = useMemo(() => {
    if (list.status !== 'ready') return [];
    const fromApi = list.data.conversations;
    const known = new Map(fromApi.map((t) => [t.conversationId, t]));
    const ids = [
      ...patch.order,
      ...fromApi.map((t) => t.conversationId).filter((id) => !patch.order.includes(id)),
    ];
    return ids.map((id) => patch.byId[id]?.summary ?? known.get(id)).filter(Boolean);
  }, [list.status, list.data, patch]);

  const inPane = Boolean(selectedId) || composing;
  const listEmpty = list.status === 'ready' && threads.length === 0;
  const showStart = listEmpty && !inPane;

  // Back from a pane to the list (under 80rem): focus the list's heading.
  const wasInPane = useRef(inPane);
  useEffect(() => {
    if (wasInPane.current && !inPane && !window.matchMedia(DESKTOP).matches) {
      listHeadingRef.current?.focus({ preventScroll: true });
    }
    wasInPane.current = inPane;
  }, [inPane]);

  // The compose box, opened from + Mới or from an empty list.
  useEffect(() => {
    if (composing && focusIntent.current === 'composer') {
      focusIntent.current = null;
      newInputRef.current?.focus();
    }
  }, [composing]);

  // Collapsing moves focus to the button that opens the list again, and back.
  useLayoutEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    (collapsed ? expandRef : collapseRef).current?.focus();
  }, [collapsed]);

  const reloadList = () => {
    setPatch(NO_PATCH);
    list.reload();
  };

  // One counter for the whole page: the start and end of every request (freshness.js).
  const stamp = useCallback(() => {
    seq.current += 1;
    return seq.current;
  }, []);

  // Puts an answer's summary in the list if it is newer than the one there; a new message
  // also moves its thread to the top (the list is ordered by latest message).
  const patchList = useCallback((conversation, version, toTop) => {
    setPatch((p) => {
      const id = conversation.conversationId;
      const byId = isNewer(version, p.byId[id]?.version)
        ? { ...p.byId, [id]: { version, summary: summaryOf(conversation) } }
        : p.byId;
      const order = toTop ? [id, ...p.order.filter((x) => x !== id)] : p.order;
      return byId === p.byId && order === p.order ? p : { order, byId };
    });
  }, []);

  // An answer the workspace accepted: the list row takes its summary, in its place.
  const onLoaded = useCallback(
    (conversation, version) => patchList(conversation, version, false),
    [patchList],
  );

  const registerLive = useCallback((conversationId, apply) => {
    const entry = { conversationId, apply };
    live.current = entry;
    return () => {
      if (live.current === entry) live.current = null;
    };
  }, []);

  const takeFocus = useCallback(() => {
    const intent = focusIntent.current;
    if (intent !== 'heading' && intent !== 'composer' && intent !== 'notice') return null;
    focusIntent.current = null;
    return intent;
  }, []);

  const setDraft = (key) => (value) => setDrafts((d) => ({ ...d, [key]: value }));

  // Sends a text from `fromKey` (NEW or a thread ID) and puts the answer where it belongs.
  // Resolves to { conversation, version } while this page is still open for the same
  // session, else null.
  async function send(fromKey, rawText) {
    const knownBefore =
      list.status === 'ready' ? new Set(threads.map((t) => t.conversationId)) : null;
    const sentFrom = view.capture();
    const sentOn = page.capture();
    const from = stamp();
    const { conversation } = await sendText(rawText.trim(), fromKey === NEW ? undefined : fromKey);
    if (!page.isCurrent(sentOn)) return null;
    const version = versionOf('write', from, stamp());
    const toId = conversation.conversationId;
    patchList(conversation, version, true);
    setDrafts((d) => ({ ...d, [fromKey]: remainder(d[fromKey] ?? '', rawText) }));

    if (view.isCurrent(sentFrom)) {
      if (toId !== fromKey) {
        handOff(user, conversation, null, version);
        setNotice({
          id: toId,
          text: movedNotice(fromKey !== NEW, knownBefore ? !knownBefore.has(toId) : null),
        });
        focusIntent.current = 'composer';
        navigate(threadHref(toId), { replace: true });
      }
    } else if (live.current?.conversationId === toId) {
      // The user opened the receiving thread while the message was out: it takes the
      // answer if it is newer than what it shows.
      live.current.apply(conversation, version);
    }
    return { conversation, version };
  }

  async function sendNew(rawText) {
    if (newBusy.current) return null;
    newBusy.current = true;
    setNewPending('send');
    try {
      return await send(NEW, rawText);
    } finally {
      newBusy.current = false;
      if (page.isCurrent(page.capture())) setNewPending('');
    }
  }

  // A row of the list: the notice of another thread goes away, and focus moves to the
  // thread's heading once it is on screen.
  const pickThread = () => {
    setNotice(null);
    focusIntent.current = 'heading';
  };
  const startNew = () => {
    setNotice(null);
    focusIntent.current = 'composer';
  };

  const collapse = () => {
    toggled.current = true;
    setCollapsed(true);
  };
  const expand = () => {
    toggled.current = true;
    setCollapsed(false);
  };

  const shownNotice = notice && notice.id === selectedId ? notice.text : '';
  const handed = selectedId ? peekHandoff(user, selectedId) : null;
  const primed = handed ? { conversation: handed.conversation, version: handed.version } : null;

  // The handed-over answer is used by the workspace's first render only.
  useEffect(() => {
    if (handed) dropHandoff(selectedId);
  }, [handed, selectedId]);

  const listToggle = collapsed ? (
    <button
      ref={expandRef}
      type="button"
      className="cu-button cu-button-outline cu-button-compact cu-expand"
      aria-controls="cu-side"
      aria-expanded="false"
      onClick={expand}
    >
      <span aria-hidden="true">»</span> Danh sách
    </button>
  ) : null;

  // Where a Hoàn thành thread continues: an open thread (no booking, not Hoàn thành, as the
  // contract's routing for a finished thread), the first in the list's order. None: the
  // finished thread's own box sends with its ID and the server decides.
  const continueTo = threads.find(
    (t) => t.status !== DONE && !t.bookingCode && t.conversationId !== selectedId,
  );

  let pane;
  if (selectedId) {
    pane = validConversationId(selectedId) ? (
      <ThreadWorkspace
        key={selectedId}
        conversationId={selectedId}
        userId={user.id}
        primed={primed}
        draft={drafts[selectedId] ?? ''}
        onDraft={setDraft(selectedId)}
        onSend={send}
        onLoaded={onLoaded}
        registerLive={registerLive}
        takeFocus={takeFocus}
        stamp={stamp}
        notice={shownNotice}
        noticeRef={noticeRef}
        listToggle={listToggle}
        continueTo={continueTo}
      />
    ) : (
      <ThreadProblem status={400} listToggle={listToggle} />
    );
  } else {
    pane = (
      <section className="cu-pane" aria-labelledby="cu-new-title">
        <header className="cu-pane-head">
          <PaneLead listToggle={listToggle} />
          <span className="cu-avatar cu-pane-avatar" aria-hidden="true">
            G
          </span>
          <div className="cu-pane-heading">
            <h2 id="cu-new-title">Nhắn studio</h2>
            <p>Studio GradStudio</p>
          </div>
        </header>
        <div className="cu-log cu-start">
          <span className="cu-avatar cu-avatar-xl" aria-hidden="true">
            G
          </span>
          <p className="cu-start-title">Hỏi studio về gói, concept và lịch trống</p>
          <p className="cu-muted cu-start-text">
            Tin nhắn vào cuộc trò chuyện chưa có booking của bạn. Nếu không có, tin vào cuộc trò
            chuyện chưa hoàn thành gần nhất; nếu cũng không có, studio mở cuộc trò chuyện mới.
          </p>
          <div className="cu-suggestions">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                className="cu-suggestion"
                onClick={() => {
                  setDraft(NEW)(s);
                  newInputRef.current?.focus();
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <Composer
          id="cu-new-text"
          value={drafts[NEW] ?? ''}
          onChange={setDraft(NEW)}
          onSend={sendNew}
          pending={newPending}
          inputRef={newInputRef}
          footer={
            <Link to="/yeu-cau" className="cu-text-link">
              <span aria-hidden="true">+</span> Gửi yêu cầu đặt lịch
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <div className={`cu-chat${inPane ? ' is-pane' : ' is-list'}`}>
      <div className="cu-chat-intro">
        <h1 className="cu-title">Tin nhắn với studio</h1>
        <p className="cu-lead">
          Hỏi về gói chụp, nhận đề xuất lịch và trả lời ngay trong cuộc trò chuyện.
        </p>
      </div>

      {showStart ? (
        <div className="cu-start-card">
          <span className="cu-avatar cu-avatar-xl" aria-hidden="true">
            G
          </span>
          <h2 ref={listHeadingRef} tabIndex={-1} className="cu-start-title">
            Bạn chưa nhắn với studio
          </h2>
          <p className="cu-muted cu-start-text">
            Hỏi studio về gói, concept và lịch trống, hoặc gửi luôn yêu cầu đặt lịch. Các cuộc trò
            chuyện của bạn sẽ hiện ở đây.
          </p>
          <div className="cu-start-actions">
            <Link
              to="/chat"
              state={{ compose: true }}
              replace={false}
              className="cu-button"
              onClick={startNew}
            >
              Bắt đầu trò chuyện
            </Link>
            <Link to="/yeu-cau" className="cu-button cu-button-outline">
              Gửi yêu cầu đặt lịch
            </Link>
          </div>
        </div>
      ) : (
        <div className={`cu-chat-layout${collapsed ? ' is-collapsed' : ''}`}>
          <nav id="cu-side" className="cu-side" aria-labelledby="cu-side-title">
            <div className="cu-side-head">
              <h2 id="cu-side-title" ref={listHeadingRef} tabIndex={-1}>
                Trò chuyện
                {list.status === 'ready' && (
                  <span className="cu-side-count"> ({threads.length})</span>
                )}
              </h2>
              <div className="cu-side-tools">
                <Link
                  to="/chat"
                  state={{ compose: true }}
                  replace={false}
                  className="cu-button cu-button-outline cu-button-compact"
                  onClick={startNew}
                >
                  <span aria-hidden="true">+</span> Mới
                </Link>
                <button
                  ref={collapseRef}
                  type="button"
                  className="cu-icon-button cu-collapse"
                  aria-label="Thu gọn danh sách"
                  aria-controls="cu-side"
                  aria-expanded="true"
                  onClick={collapse}
                >
                  <span aria-hidden="true">«</span>
                </button>
              </div>
            </div>
            <div className="cu-side-body">
              {!selectedId && (
                <p className="cu-side-new" aria-current={composing ? 'page' : undefined}>
                  Tin nhắn mới cho studio
                </p>
              )}
              <AsyncView
                status={list.status}
                error={list.error}
                onRetry={reloadList}
                isEmpty={threads.length === 0}
                loadingView={<ListSkeleton />}
                emptyMessage="Bạn chưa có cuộc trò chuyện nào với studio."
              >
                <ThreadList threads={threads} selectedId={selectedId} onPick={pickThread} />
              </AsyncView>
            </div>
          </nav>
          {pane}
        </div>
      )}
    </div>
  );
}
