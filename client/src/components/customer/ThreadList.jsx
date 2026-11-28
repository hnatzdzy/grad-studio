import { Link } from 'react-router';
import { PROPOSAL_STATUS, formatDateTime, threadTitle } from './format.js';

// The customer's threads, in the API's order (latest message first). A row shows only
// fields of the summary: status, booking code and the current proposal (its package, its
// state and the day of its first milestone). The summary has no last message or time, so
// none is shown. Each row is a link to /chat?conversationId=….
export const STATUS_TONE = {
  'Chưa trả lời': 'is-waiting',
  'Đang tư vấn': 'is-talking',
  'Đã chốt lịch': 'is-agreed',
  'Hoàn thành': 'is-done',
};

export function StatusChip({ status }) {
  return <span className={`cu-status ${STATUS_TONE[status] ?? 'is-talking'}`}>{status}</span>;
}

export const threadHref = (conversationId) =>
  '/chat?conversationId=' + encodeURIComponent(conversationId);

function firstDay(proposal) {
  const start = proposal?.items?.[0]?.start;
  return start ? formatDateTime(start).split(' ')[0] : null;
}

export default function ThreadList({ threads, selectedId, onPick }) {
  return (
    <ul className="cu-threads">
      {threads.map((thread) => {
        const proposal = thread.currentProposal;
        const day = firstDay(proposal);
        const selected = thread.conversationId === selectedId;
        return (
          <li key={thread.conversationId}>
            <Link
              to={threadHref(thread.conversationId)}
              className="cu-thread-link"
              aria-current={selected ? 'page' : undefined}
              onClick={onPick}
            >
              <span className="cu-avatar" aria-hidden="true">
                G
              </span>
              <span className="cu-thread-text">
                <span className="cu-thread-name">{threadTitle(thread)}</span>
                <span className="cu-chips">
                  <StatusChip status={thread.status} />
                  {thread.bookingCode && (
                    <span className="cu-chip">Booking {thread.bookingCode}</span>
                  )}
                </span>
                {proposal && (
                  <span className="cu-thread-sub">
                    Đề xuất: {PROPOSAL_STATUS[proposal.status] ?? proposal.status}
                  </span>
                )}
                {day && <span className="cu-thread-sub">Ngày đề xuất: {day}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
