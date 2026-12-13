import { formatDong } from '../catalogue/format.js';
import { dayKey, formatDay, formatTime } from './format.js';

// One message of a thread (export: Bubble, RequestCard, ProposalCard and the agreed note of
// ChatPage.tsx). Everything shown is the message's own snapshot from the API:
// - a proposal shows the package, total, headcount, photo count, extras and milestones it
//   was sent with, never today's catalogue; editedPhotos and headcount only when present;
// - its state comes from comparing its proposalId with the thread's currentProposal: the
//   current one shows its status (an invalidated one with the reason the API gives for
//   it), any other one was replaced by a later proposal. The reason belongs to the current
//   proposal only; an older card never borrows it;
// - the card's heading can take focus (tabIndex -1) and is described by its state, so the
//   thread can move focus there after an answer (ThreadWorkspace);
// - resources are keys (staff:mai, room:phong-b) and the customer API has no names for
//   them, so a milestone shows its label and time; the studio's text above carries names;
// - every text is rendered as text (React escapes it, white-space keeps the line breaks).
// The sender is "Bạn" when senderId is the signed-in user, otherwise the studio: the
// contract gives no name for the studio's staff, so the export's "Thảo" is not shown.

const STATE = {
  pending: { text: 'Chờ bạn trả lời', tone: 'is-waiting' },
  accepted: { text: 'Bạn đã đồng ý', tone: 'is-agreed' },
  declined: { text: 'Bạn đã từ chối', tone: 'is-talking' },
  invalidated: { text: 'Đề xuất không còn hiệu lực', tone: 'is-talking' },
};
const REPLACED = { text: 'Đã có đề xuất mới', tone: 'is-talking' };

export const AGREED_NOTE =
  'Bạn đã đồng ý giờ đề xuất. Đây chưa phải booking: studio kiểm tra lại thợ chụp, makeup và phòng rồi mới tạo booking.';

function Row({ label, children }) {
  return (
    <div className="cu-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Time({ sentAt }) {
  return (
    <p className="cu-meta">
      <time dateTime={sentAt}>{formatTime(sentAt)}</time>
    </p>
  );
}

function RequestCard({ message }) {
  const request = message.request ?? {};
  const extras = Array.isArray(request.extras) ? request.extras : [];
  return (
    <article className="cu-card is-mine" aria-labelledby={`${message.messageId}-title`}>
      <h3 id={`${message.messageId}-title`} className="cu-card-title">
        Yêu cầu đặt lịch
      </h3>
      <dl className="cu-rows">
        {request.shootType && <Row label="Loại buổi chụp">{request.shootType}</Row>}
        <Row label="Gói">{request.package ?? 'Chưa chọn gói'}</Row>
        <Row label="Ngày mong muốn">{formatDay(request.preferredStart)}</Row>
        <Row label="Giờ bắt đầu">{formatTime(request.preferredStart)}</Row>
        {Number.isInteger(request.headcount) && <Row label="Số người">{request.headcount}</Row>}
        <Row label="Dịch vụ thêm">{extras.length ? extras.join(', ') : 'Không'}</Row>
      </dl>
      {message.text && <p className="cu-card-text">{message.text}</p>}
    </article>
  );
}

// The milestones of a proposal: one "Ngày" row when they share a day, then each label with
// its time; a milestone on another day keeps its date.
function milestoneRows(items) {
  const days = new Set(items.map((item) => dayKey(item.start)));
  const sameDay = days.size === 1 && items.every((i) => dayKey(i.end) === dayKey(i.start));
  const rows = [];
  if (sameDay && items.length) rows.push(['Ngày', formatDay(items[0].start)]);
  items.forEach((item, index) => {
    const range = `${formatTime(item.start)}–${formatTime(item.end)}`;
    rows.push([
      item.label || `Mốc ${index + 1}`,
      sameDay ? range : `${formatDay(item.start)}, ${range}`,
    ]);
  });
  return rows;
}

function ProposalCard({ message, current, answerable, answer, onAnswer }) {
  const isCurrent = current?.proposalId === message.proposalId;
  const state = isCurrent ? (STATE[current.status] ?? REPLACED) : REPLACED;
  const extras = Array.isArray(message.extras) ? message.extras : [];
  const items = Array.isArray(message.items) ? message.items : [];
  const canAnswer = answerable && isCurrent && current.status === 'pending';
  const titleId = `${message.messageId}-title`;
  const errorId = `${message.messageId}-error`;
  const stateId = `${message.messageId}-state`;
  const reasonId = `${message.messageId}-reason`;
  const reason =
    isCurrent && current.status === 'invalidated' && typeof current.invalidationReason === 'string'
      ? current.invalidationReason.trim()
      : '';
  const busy = Boolean(answer?.pending);
  return (
    <article
      className="cu-card is-studio"
      aria-labelledby={titleId}
      data-proposal-id={message.proposalId}
    >
      <div className="cu-card-head">
        <h3
          id={titleId}
          className="cu-card-title"
          tabIndex={-1}
          aria-describedby={reason ? `${stateId} ${reasonId}` : stateId}
        >
          Đề xuất lịch chụp
        </h3>
        <span id={stateId} className={`cu-pill ${state.tone}`}>
          {state.text}
        </span>
      </div>
      {reason && (
        <p id={reasonId} className="cu-card-hint">
          Lý do: {reason}
        </p>
      )}
      {message.text && <p className="cu-card-reason">{message.text}</p>}
      <dl className="cu-rows cu-rows-ruled">
        {milestoneRows(items).map(([label, value], i) => (
          <Row key={i} label={label}>
            {value}
          </Row>
        ))}
        {message.package && <Row label="Gói">{message.package}</Row>}
        {Number.isInteger(message.price) && <Row label="Tổng giá">{formatDong(message.price)}</Row>}
        {Number.isInteger(message.headcount) && <Row label="Số người">{message.headcount}</Row>}
        {Number.isInteger(message.editedPhotos) && (
          <Row label="Ảnh chỉnh">{message.editedPhotos} ảnh</Row>
        )}
        <Row label="Dịch vụ thêm">{extras.length ? extras.join(', ') : 'Không'}</Row>
      </dl>
      {canAnswer && (
        <>
          <div className="cu-card-actions">
            <button
              type="button"
              className="cu-button"
              disabled={busy}
              aria-describedby={answer?.error ? errorId : undefined}
              onClick={() => onAnswer(message.proposalId, 'accepted')}
            >
              {answer?.pending === 'accepted' ? 'Đang gửi…' : 'Đồng ý'}
            </button>
            <button
              type="button"
              className="cu-button cu-button-outline"
              disabled={busy}
              aria-describedby={answer?.error ? errorId : undefined}
              onClick={() => onAnswer(message.proposalId, 'declined')}
            >
              {answer?.pending === 'declined' ? 'Đang gửi…' : 'Từ chối'}
            </button>
          </div>
          <p className="cu-card-hint">
            Đồng ý là thống nhất giờ, studio sẽ kiểm tra lại rồi mới tạo booking.
          </p>
        </>
      )}
      {answer?.error && (
        <p id={errorId} className="cu-card-error" role="alert" tabIndex={-1}>
          {answer.error}
        </p>
      )}
    </article>
  );
}

// showAuthor: the first studio message of a run gets the "Studio" line, as in the export.
// agreedNote: this answer accepted the current proposal and the thread has no booking yet.
export default function MessageItem({
  message,
  mine,
  showAuthor,
  currentProposal,
  answerable,
  answer,
  onAnswer,
  agreedNote,
}) {
  const text = typeof message.text === 'string' ? message.text : '';
  const side = mine ? 'is-mine' : 'is-studio';
  const sender = <span className="cu-visually-hidden">{mine ? 'Bạn: ' : 'Studio: '}</span>;

  if (message.kind === 'proposal') {
    return (
      <li className={`cu-message ${side}`}>
        {showAuthor && !mine && <p className="cu-author">Studio</p>}
        <ProposalCard
          message={message}
          current={currentProposal}
          answerable={answerable}
          answer={answer}
          onAnswer={onAnswer}
        />
        <Time sentAt={message.sentAt} />
      </li>
    );
  }

  if (message.kind === 'bookingRequest') {
    return (
      <li className={`cu-message ${side}`}>
        <RequestCard message={message} />
        <Time sentAt={message.sentAt} />
      </li>
    );
  }

  // text, proposalAnswer, and any kind this screen does not know yet: its text.
  return (
    <li className={`cu-message ${side}`}>
      {showAuthor && !mine && <p className="cu-author">Studio</p>}
      <p className="cu-bubble">
        {sender}
        {text}
      </p>
      <Time sentAt={message.sentAt} />
      {agreedNote && <p className="cu-note">{AGREED_NOTE}</p>}
    </li>
  );
}
