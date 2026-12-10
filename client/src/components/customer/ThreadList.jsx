import { Link } from 'react-router';
import { threadTitle } from './format.js';

// The customer's threads (export: ListItem and the two groups of ChatPage.tsx), in the
// API's order (latest message first), split into Đang mở and Đã hoàn thành by `status`.
// A row shows only fields of the summary. The export's last-message preview, time and
// unread dot have no field in the summary, so the second line says where the thread stands,
// from the summary's own fields (status, booking code, current proposal), and the dot marks
// a proposal waiting for her answer. No date is repeated there: the proposal's day is on its
// card and in Chi tiết. No thread detail is loaded to fill a row. Each row is a link to /chat?conversationId=….
export const STATUS_TONE = {
  'Chưa trả lời': 'is-waiting',
  'Đang tư vấn': 'is-talking',
  'Đã chốt lịch': 'is-agreed',
  'Hoàn thành': 'is-done',
};

export const DONE = 'Hoàn thành';

export function StatusChip({ status, compact = false }) {
  return (
    <span
      className={`cu-status ${STATUS_TONE[status] ?? 'is-talking'}${compact ? ' is-compact' : ''}`}
    >
      {status}
    </span>
  );
}

export const threadHref = (conversationId) =>
  '/chat?conversationId=' + encodeURIComponent(conversationId);

function stateLine(thread) {
  if (thread.status === DONE) return 'Cuộc trò chuyện đã hoàn thành';
  if (thread.bookingCode) return `Booking ${thread.bookingCode} đã được tạo`;
  switch (thread.currentProposal?.status) {
    case 'pending':
      return 'Đang chờ bạn trả lời đề xuất';
    case 'accepted':
      return 'Bạn đã đồng ý đề xuất';
    case 'declined':
      return 'Bạn đã từ chối đề xuất';
    case 'invalidated':
      return 'Đề xuất không còn hiệu lực';
    default:
      return 'Chưa có đề xuất lịch';
  }
}

function Row({ thread, selected, onPick }) {
  const proposal = thread.currentProposal;
  const waiting = proposal?.status === 'pending' && !thread.bookingCode && thread.status !== DONE;
  return (
    <li>
      <Link
        to={threadHref(thread.conversationId)}
        className={`cu-row-link${waiting ? ' is-waiting' : ''}`}
        aria-current={selected ? 'page' : undefined}
        onClick={onPick}
      >
        <span className="cu-row-title">{threadTitle(thread)}</span>
        <span className="cu-row-line">
          <span className="cu-row-preview">{stateLine(thread)}</span>
          {waiting && (
            <span className="cu-row-dot">
              <span className="cu-visually-hidden">Đề xuất đang chờ bạn trả lời</span>
            </span>
          )}
        </span>
        <span className="cu-row-chips">
          <StatusChip status={thread.status} compact />
          {thread.bookingCode && <span className="cu-chip is-compact">{thread.bookingCode}</span>}
        </span>
      </Link>
    </li>
  );
}

export default function ThreadList({ threads, selectedId, onPick }) {
  const open = threads.filter((t) => t.status !== DONE);
  const done = threads.filter((t) => t.status === DONE);
  const group = (id, title, items) =>
    items.length > 0 && (
      <section className="cu-group" aria-labelledby={id}>
        <h3 id={id} className="cu-group-title">
          {title}
        </h3>
        <ul className="cu-rows-list">
          {items.map((thread) => (
            <Row
              key={thread.conversationId}
              thread={thread}
              selected={thread.conversationId === selectedId}
              onPick={onPick}
            />
          ))}
        </ul>
      </section>
    );
  return (
    <>
      {group('cu-group-open', 'Đang mở', open)}
      {group('cu-group-done', 'Đã hoàn thành', done)}
    </>
  );
}
