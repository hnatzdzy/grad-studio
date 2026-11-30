import { useId, useState } from 'react';
import AsyncView from '../../AsyncView.jsx';
import FocusReveal from '../../catalogue/FocusReveal.jsx';
import GlitterCascade from './GlitterCascade.jsx';
import { POST_SHOOT_STEPS, STATUS_TONE, receiveStage, safeHttpUrl } from './galleryModel.js';
import '../../catalogue/catalogue.css';
import '../customer.css';
import './gallery.css';

// K12 Nhận ảnh, after ReceivePhotosPage.tsx of the full prototype export. A view only:
// its container, pages/customer/ReceivePhotosPage.jsx, loads
// GET /api/bookings/{code}/gallery and calls POST …/receive; this file shows the gallery's fields and calls back. Opening the final
// link is a plain link; confirming is onReceive(), and the status shown changes only when
// the container passes the server's answer. The prototype's edited-photo count, due date,
// percentage and rating form are not here: the contract has none of them.
//
// Props:
// - status, error, onRetry: the gallery load (for <AsyncView>); gallery: the object.
// - receive: { status: 'idle' | 'sending' | 'error' | 'done', error }; onReceive().
//   'done' means the server answered 200; only then the glitter runs.
// - backLink, chooseLink: nodes from the container (router links), or nothing.

// Paid in full, no final link yet: one card per edit job status (receiveStage). Each says
// only what editStatus says; an unknown or null status never reads as "đang chỉnh". No
// edited count, due date or percentage: the gallery has none.
const PAID_CARDS = {
  'edit-waiting': {
    title: 'Chờ studio chỉnh ảnh',
    next: 'Studio chưa bắt đầu chỉnh. Khi chỉnh xong, studio gắn link file cuối ở đây.',
  },
  editing: {
    title: 'Studio đang chỉnh ảnh',
    next: 'Khi chỉnh xong, studio gắn link file cuối ở đây.',
  },
  edited: {
    title: 'Studio đã chỉnh xong ảnh',
    next: 'Đang chờ studio gắn link file cuối. Khi có link, bạn tải ảnh và bấm Nhận ảnh tại đây.',
  },
  'edit-unknown': {
    title: 'Chưa có trạng thái chỉnh ảnh',
    next: 'Màn hình chưa nhận được trạng thái chỉnh ảnh của booking này. Studio gắn link file cuối ở đây khi chỉnh xong.',
  },
};

function Steps({ current }) {
  return (
    <ol className="cu-g-steps" aria-label="Các bước sau buổi chụp">
      {POST_SHOOT_STEPS.map((label, i) => {
        const done = current !== null && i < current;
        const now = current !== null && i === current;
        return (
          <li
            key={label}
            className={`cu-g-step${done ? ' is-done' : ''}${now ? ' is-now' : ''}`}
            aria-current={now ? 'step' : undefined}
          >
            <span className="cu-g-step-mark" aria-hidden="true">
              {done ? '✓' : i + 1}
            </span>
            <span>{label}</span>
            {done && <span className="cu-visually-hidden">, đã xong</span>}
          </li>
        );
      })}
    </ol>
  );
}

function FinalLink({ gallery, linkId }) {
  const [copy, setCopy] = useState('');
  const href = safeHttpUrl(gallery.finalFileUrl);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(gallery.finalFileUrl);
      setCopy('Đã sao chép link.');
    } catch {
      setCopy('Không sao chép được. Hãy chọn link và sao chép.');
    }
  };

  return (
    <div className="cu-g-link">
      <p id={linkId} className="cu-g-link-label">
        Link tải file cuối của {gallery.bookingCode}
      </p>
      <p className="cu-g-link-url">{gallery.finalFileUrl}</p>
      <div className="cu-g-link-actions">
        {href && (
          <a
            className="cu-button cu-button-outline"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-describedby={linkId}
          >
            Mở link ảnh
            <span className="cu-visually-hidden"> (mở trong thẻ mới)</span>
          </a>
        )}
        <button type="button" className="cu-button cu-button-outline" onClick={copyLink}>
          Sao chép link
        </button>
        <span role="status" className="cu-g-copied">
          {copy}
        </span>
      </div>
    </div>
  );
}

export default function ReceivePhotosView({
  status,
  error,
  onRetry,
  gallery,
  receive,
  onReceive,
  backLink,
  chooseLink,
}) {
  const uid = useId();
  const ready = status === 'ready' && gallery;
  const stage = ready ? receiveStage(gallery) : null;
  const sending = receive?.status === 'sending';

  let receiveWhy = null;
  if (!gallery?.canReceive) receiveWhy = gallery?.receiveNotice ?? 'Chưa thể nhận ảnh.';
  else if (!onReceive) receiveWhy = 'Chức năng nhận ảnh chưa sẵn sàng.';
  else if (sending) receiveWhy = 'Đang gửi xác nhận nhận ảnh…';
  const canReceive = receiveWhy === null;

  let card = null;
  if (stage?.key === 'cancelled') {
    card = (
      <div className="cu-g-card-body">
        <h2>Booking đã hủy</h2>
        <p className="cu-muted">{gallery.receiveNotice ?? 'Booking này không thể nhận ảnh.'}</p>
      </div>
    );
  } else if (stage?.key === 'before' || stage?.key === 'choose') {
    card = (
      <div className="cu-g-card-body">
        <h2>Chưa tới bước nhận ảnh</h2>
        <p className="cu-muted">
          Sau buổi chụp, bạn chọn
          {Number.isInteger(gallery.photoLimit) ? ` tối đa ${gallery.photoLimit}` : ''} ảnh cần
          chỉnh và thanh toán phần còn lại. Studio chỉnh xong sẽ gắn link file cuối ở đây.
        </p>
        {gallery.receiveNotice && <p className="cu-callout">{gallery.receiveNotice}</p>}
        {stage.key === 'choose' && chooseLink}
      </div>
    );
  } else if (stage && PAID_CARDS[stage.key]) {
    const copy = PAID_CARDS[stage.key];
    const count = gallery.selection?.photoIds?.length ?? 0;
    card = (
      <div className="cu-g-card-body">
        <h2>{copy.title}</h2>
        {stage.key !== 'edit-unknown' && (
          <p>
            Trạng thái chỉnh ảnh: <span className="cu-chip">{gallery.editStatus}</span>
          </p>
        )}
        {count > 0 && <p>Bạn đã chọn {count} ảnh để studio chỉnh.</p>}
        <p className="cu-muted">{copy.next}</p>
        {gallery.receiveNotice && <p className="cu-callout">{gallery.receiveNotice}</p>}
      </div>
    );
  } else if (stage?.key === 'link') {
    card = (
      <div className="cu-g-card-body">
        <FocusReveal as="h2" step={110} lines={['Ảnh của bạn đã sẵn sàng']} />
        <p>Mở link để tải file về, rồi bấm Nhận ảnh để hoàn thành buổi chụp.</p>
        <FinalLink gallery={gallery} linkId={`${uid}-link`} />
        <button
          type="button"
          className="cu-button cu-g-receive"
          onClick={canReceive ? onReceive : undefined}
          disabled={!canReceive}
          aria-describedby={`${uid}-why`}
          aria-busy={sending || undefined}
        >
          {sending ? 'Đang gửi…' : 'Nhận ảnh'}
        </button>
        <p id={`${uid}-why`} className="cu-g-why">
          {receiveWhy ??
            `Bấm khi bạn đã tải đủ file. Booking ${gallery.bookingCode} sẽ chuyển sang Hoàn thành.`}
        </p>
        {receive?.status === 'error' && receive.error && (
          <p className="cu-g-alert" role="alert">
            {receive.error.message}
          </p>
        )}
      </div>
    );
  } else if (stage?.key === 'done') {
    card = (
      <div className="cu-g-card-body">
        <p className="cu-g-paid cu-g-done" role="status">
          <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
            <path d="m2.5 6.2 2.3 2.3 4.7-5" />
          </svg>
          Buổi chụp {gallery.bookingCode} đã hoàn thành. Cảm ơn bạn đã chọn GradStudio.
        </p>
        {gallery.finalFileUrl && <FinalLink gallery={gallery} linkId={`${uid}-link`} />}
      </div>
    );
  }

  const tone = ready ? (STATUS_TONE[gallery.bookingStatus] ?? '') : '';

  return (
    <div className="cu-g">
      {receive?.status === 'done' && gallery?.bookingStatus === 'Hoàn thành' && <GlitterCascade />}
      <header className="cu-g-head">
        {backLink}
        <div className="cu-g-title-row">
          <h1 className="cu-title">Nhận ảnh</h1>
          {ready && (
            <span key={gallery.bookingStatus} className={`cu-status ${tone} cu-g-pop`}>
              {gallery.bookingStatus}
            </span>
          )}
        </div>
        {ready && (
          <p className="cu-lead cu-g-lead">
            Booking {gallery.bookingCode}, {gallery.package}.
          </p>
        )}
      </header>
      <AsyncView status={status} error={error} onRetry={onRetry} loadingMessage="Đang tải…">
        {ready && (
          <>
            <Steps current={stage.step} />
            <div className="cu-g-panel" aria-live="polite">
              {card}
            </div>
          </>
        )}
      </AsyncView>
    </div>
  );
}
