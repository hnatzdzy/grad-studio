import { formatDong } from '../catalogue/format.js';
import { PROPOSAL_STATUS, formatDateTime, formatRange } from './format.js';

// One message of a thread (export: ChatBubble, RequestCard, ProposalCard of ChatPage.tsx).
// Everything shown is the message's own snapshot from the API:
// - a proposal shows the package, total, extras, headcount and milestones it was sent
//   with, never today's catalogue; editedPhotos only when the snapshot has it;
// - its state comes from comparing its proposalId with the thread's currentProposal;
// - resources are keys (staff:mai, room:phong-b) with no customer endpoint for their
//   names, so the milestones show their label and time only, and the studio's own text
//   carries any names;
// - every text is rendered as text (React escapes it), never as HTML.
// The sender is "Bạn" when senderId is the signed-in user, otherwise the studio: the
// contract gives no name for the studio's staff.

function Row({ label, children }) {
  return (
    <div className="cu-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Meta({ mine, sentAt }) {
  return (
    <p className="cu-meta">
      <span className="cu-visually-hidden">{mine ? 'Bạn gửi lúc ' : 'Studio gửi lúc '}</span>
      <time dateTime={sentAt}>{formatDateTime(sentAt)}</time>
    </p>
  );
}

function RequestCard({ request }) {
  const extras = Array.isArray(request?.extras) ? request.extras : [];
  return (
    <>
      <h3 className="cu-card-title">Yêu cầu đặt lịch</h3>
      <dl className="cu-rows">
        <Row label="Gói">{request?.package ?? 'Chưa chọn gói'}</Row>
        {request?.shootType && <Row label="Loại buổi chụp">{request.shootType}</Row>}
        <Row label="Thời gian mong muốn">{formatDateTime(request?.preferredStart)}</Row>
        {request?.headcount !== undefined && <Row label="Số người">{request.headcount}</Row>}
        <Row label="Dịch vụ thêm">{extras.length ? extras.join(', ') : 'Không'}</Row>
      </dl>
    </>
  );
}

function ProposalCard({ message, current }) {
  const isCurrent = current?.proposalId === message.proposalId;
  const state = isCurrent
    ? (PROPOSAL_STATUS[current.status] ?? current.status)
    : 'Đã được thay bằng đề xuất mới';
  const tone = isCurrent ? current.status : 'replaced';
  const extras = Array.isArray(message.extras) ? message.extras : [];
  const items = Array.isArray(message.items) ? message.items : [];
  return (
    <>
      <h3 className="cu-card-title">Đề xuất lịch chụp</h3>
      <p className={`cu-proposal-state is-${tone}`}>{state}</p>
      <dl className="cu-rows">
        {message.package && <Row label="Gói">{message.package}</Row>}
        {Number.isInteger(message.price) && (
          <Row label="Tổng giá đề xuất">{formatDong(message.price)}</Row>
        )}
        {Number.isInteger(message.headcount) && <Row label="Số người">{message.headcount}</Row>}
        {Number.isInteger(message.editedPhotos) && (
          <Row label="Ảnh chỉnh">{message.editedPhotos} ảnh</Row>
        )}
        <Row label="Dịch vụ thêm">{extras.length ? extras.join(', ') : 'Không'}</Row>
      </dl>
      {items.length > 0 && (
        <ul className="cu-milestones" aria-label="Lịch đề xuất">
          {items.map((item, i) => (
            <li key={i}>
              <span className="cu-milestone-label">{item.label}</span>
              <span>{formatRange(item.start, item.end)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function MessageItem({ message, mine, currentProposal }) {
  const text = typeof message.text === 'string' ? message.text : '';
  const side = mine ? 'is-mine' : 'is-studio';

  if (message.kind === 'proposalAnswer') {
    return (
      <li className="cu-message is-note">
        <p className="cu-note-bubble">{text}</p>
        <Meta mine={mine} sentAt={message.sentAt} />
      </li>
    );
  }

  if (message.kind === 'bookingRequest' || message.kind === 'proposal') {
    return (
      <li className={`cu-message ${side}`}>
        <article className={`cu-card ${message.kind === 'proposal' ? 'is-proposal' : ''}`}>
          {message.kind === 'proposal' ? (
            <ProposalCard message={message} current={currentProposal} />
          ) : (
            <RequestCard request={message.request} />
          )}
          {text && <p className="cu-card-text">{text}</p>}
        </article>
        <Meta mine={mine} sentAt={message.sentAt} />
      </li>
    );
  }

  // text, and any kind this screen does not know yet: its text only.
  return (
    <li className={`cu-message ${side}`}>
      <p className="cu-bubble">{text}</p>
      <Meta mine={mine} sentAt={message.sentAt} />
    </li>
  );
}
