import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { listMyConversations, sendText, summaryOf } from '../../api/conversations.js';
import { useApi } from '../../api/useApi.js';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../../components/AsyncView.jsx';
import Composer from '../../components/customer/Composer.jsx';
import ThreadList, { threadHref } from '../../components/customer/ThreadList.jsx';
import ThreadWorkspace, { ThreadProblem } from '../../components/customer/ThreadWorkspace.jsx';
import { dropHandoff, handOff, peekHandoff } from '../../components/customer/chatHandoff.js';
import { validConversationId } from '../../components/customer/format.js';
import { isNewer, versionOf } from '../../components/customer/freshness.js';
import { useViewToken } from '../../components/customer/useViewToken.js';
import '../../components/customer/customer.css';

// K5, F3: the customer's chat with the studio (export: ChatPage.tsx, which shows one fixed
// thread; the API has a list, so this screen adds it beside the thread).
// - /chat: the list and the box "Nhắn studio". That box sends a text without
//   conversationId, so the server picks the thread (docs/api/conversations-customer.md,
//   *Which thread a message goes to*); the screen then moves to the thread of the answer.
// - /chat?conversationId=<id>: that thread. An empty value counts as no thread; an ID the
//   contract refuses sends no request. The query is read here and only the ID goes into the
//   API path; location.search is never passed on.
// - Under 48rem the list and the thread are two views (the thread has a link back to the
//   list); from 48rem they sit side by side.
// - GET /api/conversations once; each thread is loaded by its workspace. The list is kept
//   up to date from the answers of the page's own GETs and POSTs, without a new list GET.
// - Drafts are kept per thread (and one for "Nhắn studio") while the page is open; they go
//   with the page when the user signs out or leaves.
// - An answer acts on the screen only where it was sent from (useViewToken): if the user
//   moved to another thread, went Back, left the page or signed out meanwhile, it never
//   moves the URL, writes a notice or hands data over. While the page is still open it
//   updates the list, the draft it was sent from and the thread it landed in (versioned,
//   freshness.js). The server has the message either way; opening a thread reads it.

const NEW = 'new';
const NO_PATCH = { order: [], byId: {} };

// What is left of a draft once `sent` has gone out: what the user typed meanwhile.
function remainder(current, sent) {
  if (current === sent) return '';
  if (current.startsWith(sent)) return current.slice(sent.length).replace(/^\s+/, '');
  return current;
}

// The status line once the server put a text in another thread than the one on screen.
// isNew: the thread was not in the list before (null when the list was not loaded). A text
// only leaves a thread the user wrote in when that thread is `Hoàn thành`.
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
    <div className="cu-threads" role="status" aria-label="Đang tải danh sách cuộc trò chuyện">
      {[0, 1, 2].map((i) => (
        <div key={i} className="cu-skeleton-row" aria-hidden="true" />
      ))}
    </div>
  );
}

export default function ChatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const raw = params.get('conversationId');
  const selectedId = raw ? raw : null;

  const location = useLocation();
  const list = useApi(listMyConversations);
  const [patch, setPatch] = useState(NO_PATCH);
  const [drafts, setDrafts] = useState({});
  const [notice, setNotice] = useState(() => {
    const handed = selectedId && peekHandoff(user, selectedId);
    return handed?.notice ? { id: selectedId, text: handed.notice } : null;
  });
  const [newPending, setNewPending] = useState('');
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

  // The notice handed over by /yeu-cau, and the list after its back link. A thread's
  // heading or box is focused by the workspace, through takeFocus.
  useEffect(() => {
    const intent = focusIntent.current;
    if (intent === 'notice') {
      focusIntent.current = null;
      noticeRef.current?.focus();
    } else if (intent === 'list' && !selectedId) {
      focusIntent.current = null;
      listHeadingRef.current?.focus();
    }
  }, [selectedId]);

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

  const reloadList = () => {
    setPatch(NO_PATCH);
    list.reload();
  };

  // One counter for the whole page: the version of each answer (freshness.js).
  const stamp = useCallback(() => {
    seq.current += 1;
    return seq.current;
  }, []);

  // Puts an answer's summary in the list if it is newer than the one there; a new message
  // also moves its thread to the top (the list is ordered by latest message).
  const patchList = useCallback((conversation, at, toTop) => {
    setPatch((p) => {
      const id = conversation.conversationId;
      const version = versionOf(conversation, at);
      const byId = isNewer(version, p.byId[id])
        ? { ...p.byId, [id]: { ...version, summary: summaryOf(conversation) } }
        : p.byId;
      const order = toTop ? [id, ...p.order.filter((x) => x !== id)] : p.order;
      return byId === p.byId && order === p.order ? p : { order, byId };
    });
  }, []);

  // An answer the workspace accepted: the list row takes its summary, in its place.
  const onLoaded = useCallback(
    (conversation, at) => patchList(conversation, at, false),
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
    if (intent !== 'heading' && intent !== 'composer') return null;
    focusIntent.current = null;
    return intent;
  }, []);

  const setDraft = (key) => (value) => setDrafts((d) => ({ ...d, [key]: value }));

  // Sends a text from `fromKey` (NEW or a thread ID) and puts the answer where it belongs.
  // Resolves to the answer while this page is still open for the same session, else null.
  async function send(fromKey, rawText) {
    const knownBefore =
      list.status === 'ready' ? new Set(threads.map((t) => t.conversationId)) : null;
    const sentFrom = view.capture();
    const sentOn = page.capture();
    const at = stamp();
    const { conversation } = await sendText(rawText.trim(), fromKey === NEW ? undefined : fromKey);
    if (!page.isCurrent(sentOn)) return null;
    const toId = conversation.conversationId;
    patchList(conversation, at, true);
    setDrafts((d) => ({ ...d, [fromKey]: remainder(d[fromKey] ?? '', rawText) }));

    if (view.isCurrent(sentFrom)) {
      if (toId !== fromKey) {
        handOff(user, conversation, null);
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
      live.current.apply(conversation);
    }
    return conversation;
  }

  async function sendNew(rawText) {
    if (newBusy.current) return null;
    newBusy.current = true;
    setNewPending('send');
    try {
      return await send(NEW, rawText);
    } finally {
      newBusy.current = false;
      setNewPending('');
    }
  }

  // A row of the list or the link back to it: the notice of another thread goes away,
  // and focus moves to what the user asked for.
  const pickThread = () => {
    setNotice(null);
    focusIntent.current = 'heading';
  };
  const backToList = () => {
    setNotice(null);
    focusIntent.current = 'list';
  };

  const shownNotice = notice && notice.id === selectedId ? notice.text : '';
  const primed = selectedId ? (peekHandoff(user, selectedId)?.conversation ?? null) : null;

  // The handed-over answer is used by the workspace's first render only.
  useEffect(() => {
    if (primed) dropHandoff(selectedId);
  }, [primed, selectedId]);

  return (
    <div className={`cu-chat${selectedId ? ' has-thread' : ''}`}>
      <h1 className="cu-title">Tin nhắn với studio</h1>
      <p className="cu-lead">
        Hỏi về gói chụp, concept và lịch trống. Studio trả lời và gửi đề xuất giờ ngay trong cuộc
        trò chuyện.
      </p>
      <p ref={noticeRef} className="cu-notice" role="status" tabIndex={-1}>
        {shownNotice}
      </p>

      <div className="cu-chat-grid">
        <section className="cu-list" aria-labelledby="cu-list-title">
          <h2 id="cu-list-title" ref={listHeadingRef} tabIndex={-1} className="cu-label">
            Các cuộc trò chuyện
          </h2>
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
        </section>

        <div className="cu-main">
          {selectedId ? (
            <>
              <Link to="/chat" className="cu-back" onClick={backToList}>
                <span aria-hidden="true">←</span> Tất cả cuộc trò chuyện
              </Link>
              {validConversationId(selectedId) ? (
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
                />
              ) : (
                <ThreadProblem status={400} />
              )}
            </>
          ) : (
            <section className="cu-new" aria-labelledby="cu-new-title">
              <h2 id="cu-new-title">Nhắn studio</h2>
              <p className="cu-muted">
                Studio nhận tin trong cuộc trò chuyện đang tư vấn của bạn, hoặc mở cuộc trò chuyện
                mới nếu bạn chưa có. Muốn mở lại một cuộc trò chuyện cũ, bạn chọn trong danh sách.
              </p>
              <Composer
                id="cu-new-text"
                label="Tin nhắn"
                value={drafts[NEW] ?? ''}
                onChange={setDraft(NEW)}
                onSend={sendNew}
                pending={newPending}
                inputRef={newInputRef}
              />
              <div className="cu-new-actions">
                <Link to="/yeu-cau" className="cu-button cu-button-outline">
                  Gửi yêu cầu đặt lịch
                </Link>
                <Link to="/goi" className="cu-button cu-button-outline">
                  Xem các gói chụp
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
