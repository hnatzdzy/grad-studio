import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import AsyncView from '../../AsyncView.jsx';
import { formatDateTime } from '../format.js';
import PhotoGrid from './PhotoGrid.jsx';
import PhotoStack from './PhotoStack.jsx';
import RollingNumber from './RollingNumber.jsx';
import useBarSticks from './useBarSticks.js';
import CustomerPhotoNotes from './CustomerPhotoNotes.jsx';
import { notesChanged } from './selectionNotes.js';
import {
  EMPTY_CHOICE_MESSAGE,
  formatDong,
  isDirty,
  lockReason,
  overLimitMessage,
  previewIndex,
  saveErrors,
  sortByPreview,
} from './galleryModel.js';
import '../customer.css';
import './gallery.css';

// K11 Chọn ảnh cần chỉnh, after ChoosePhotosPage.tsx of the full prototype export. A view
// only: its container, pages/customer/ChoosePhotosPage.jsx, loads
// GET /api/bookings/{code}/gallery, keeps the draft, fetches the preview bytes with the
// Bearer header and passes them in as object URLs, and calls PUT …/selection. This file
// sends no request, stores nothing and never decides that a save or a payment succeeded.
//
// Props:
// - status, error, onRetry: the gallery load, as useApi() gives them (for <AsyncView>).
// - gallery: the gallery object of docs/api/gallery.md once loaded.
// - draft: the photo IDs the customer has ticked; onDraftChange(nextIds).
// - save: { status: 'idle' | 'saving' | 'error', error, sentIds }; onSave(). The draft
//   cannot change while saving, so the answer never wipes a newer draft.
// - pay: { status: 'idle' | 'starting' | 'choosing' | 'error', error }; onPayRemaining().
//   Without onPayRemaining the button stays disabled and says why.
// - payBooking: { status: 'loading' | 'ready' | 'error', error, onRetry }, the customer
//   booking the payment dialog needs; its error has its own Thử lại and leaves the gallery,
//   the draft and the notes as they are.
// - paymentLink(id, className, label): a router link to /thanh-toan-thu/{id}, for a live
//   remaining attempt served in gallery.remainingPayments and for the PO 37 409 details.
// - notice: a sentence from the container about the draft after a reload, or nothing.
// - images: { [photoId]: { status, src } }; onNeedPhoto(id), onRetryPhoto(id). A ready
//   src that fails to load or decode is shown as that photo's error with Thử lại, which
//   calls onRetryPhoto(id); the view never fetches or retries by itself.
// - backLink, progressLink: nodes from the container (router links), or nothing.

const PAYMENT_ID = /^pay-[0-9]+$/;
// The grid shows this many previews per page; the one-by-one view goes through all of them.
export const PAGE_SIZE = 24;

// The attempt to resume after a PO 37 409: its ID, only when the details are well formed.
function resumeOf(error) {
  if (error?.status !== 409) return null;
  const { paymentId, expiresAt } = error.details ?? {};
  if (typeof paymentId !== 'string' || !PAYMENT_ID.test(paymentId)) return null;
  if (typeof expiresAt !== 'string' || !Number.isFinite(Date.parse(expiresAt))) return null;
  return paymentId;
}

function SkeletonGrid() {
  return (
    <div role="status" className="cu-g-skeleton">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="cu-g-skeleton-tile" />
      ))}
      <span className="cu-visually-hidden">Đang tải ảnh xem trước…</span>
    </div>
  );
}

export default function ChoosePhotosView({
  status,
  error,
  onRetry,
  gallery,
  draft,
  onDraftChange,
  draftNotes = {},
  onNoteChange,
  save,
  onSave,
  pay,
  onPayRemaining,
  payBooking,
  paymentLink,
  images,
  onNeedPhoto,
  onRetryPhoto,
  notice,
  backLink,
  progressLink,
}) {
  const uid = useId();
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('grid');
  const [zoom, setZoom] = useState(null);
  // The over-limit warning belongs to the gallery it was raised on: a successful save brings a
  // new gallery from the server, and the warning goes with the old one.
  const [overLimitOn, setOverLimitOn] = useState(null);
  const [page, setPage] = useState(0);
  // Previews whose ready object URL failed to load or decode: photoId -> the srcs that
  // failed. The src, not the photo, is broken: a new src from the container is tried again.
  const [broken, setBroken] = useState(() => new Map());
  // Unticking the last photo under Đã chọn removes the control that had focus; focus then
  // goes to the sentence that replaces the list.
  const noneRef = useRef(null);
  const focusNone = useRef(false);
  // Unticking a photo under Đã chọn in the grid removes its tile, and the checkbox that had
  // focus with it; focus then goes to the checkbox of the photo that took its place (or
  // the one before it, for the last tile).
  const gridRef = useRef(null);
  const focusAfter = useRef(null);
  // The bar under the photos (below 80rem) sticks to the bottom only while it leaves the
  // photos enough room (useBarSticks); otherwise it scrolls with the page where it stands.
  const [bar, setBar] = useState(null);
  const barSticks = useBarSticks(bar);
  // The pay button is disabled while the provider choice is open, so the browser cannot give
  // focus back to it when F7's dialog closes; it is given back here, to the visible one.
  const rootRef = useRef(null);
  const lastPay = useRef(pay?.status ?? 'idle');
  useEffect(() => {
    const before = lastPay.current;
    const now = pay?.status ?? 'idle';
    lastPay.current = now;
    if (before !== 'choosing' || (now !== 'idle' && now !== 'error')) return;
    const buttons = rootRef.current?.querySelectorAll('[data-pay-button]') ?? [];
    [...buttons].find((b) => b.getClientRects().length > 0 && !b.disabled)?.focus();
  }, [pay?.status]);

  const ready = status === 'ready' && gallery;
  const overLimit = overLimitOn !== null && overLimitOn === gallery;
  const previews = useMemo(() => (ready ? (gallery.previews ?? []) : []), [ready, gallery]);
  const index = useMemo(() => previewIndex(gallery), [gallery]);
  const ids = useMemo(() => draft ?? [], [draft]);
  const chosen = useMemo(() => new Set(ids), [ids]);
  const saved = gallery?.selection?.photoIds ?? [];
  const limit = Number.isInteger(gallery?.photoLimit) ? gallery.photoLimit : null;
  const saving = save?.status === 'saving';
  const dirty =
    ready && (isDirty(ids, saved) || notesChanged(ids, draftNotes, gallery.selection?.notes));
  const invalidNotes = ids.some((id) => (draftNotes[id] ?? '').length > 500);
  const locked = ready ? lockReason(gallery) : null;
  const unavailable =
    ready && limit === null ? 'Chưa có số ảnh chỉnh của gói, chưa chọn được ảnh.' : null;
  const blocked = locked ?? unavailable;
  const errors = saveErrors(save?.status === 'error' ? save.error : null, save?.sentIds);

  const ID = {
    lock: `${uid}-lock`,
    busy: `${uid}-busy`,
    over: `${uid}-over`,
    saveWhy: `${uid}-save-why`,
    payWhy: `${uid}-pay-why`,
    barWhy: `${uid}-bar-why`,
    photo: (id) => `${uid}-err-${id}`,
    zoom: (id) => `${uid}-zoom-${id}`,
  };
  const describedBy = [
    blocked ? ID.lock : null,
    saving ? ID.busy : null,
    overLimit ? ID.over : null,
  ]
    .filter(Boolean)
    .join(' ');

  const toggle = (id, wantOn) => {
    if (blocked || saving || !onDraftChange) return;
    if (!wantOn) {
      setOverLimitOn(null);
      const rest = ids.filter((x) => x !== id);
      if (filter === 'chosen' && rest.length === 0) focusNone.current = true;
      else if (filter === 'chosen' && view === 'grid') {
        const at = onPage.findIndex((p) => p.photoId === id);
        const next = onPage[at + 1] ?? onPage[at - 1];
        if (next) focusAfter.current = next.photoId;
      }
      onDraftChange(rest);
      return;
    }
    if (limit !== null && ids.length >= limit) {
      setOverLimitOn(gallery);
      return;
    }
    setOverLimitOn(null);
    onDraftChange(sortByPreview([...ids, id], index));
  };

  const onBroken = useCallback(
    (id, src) =>
      setBroken((map) => {
        if (map.get(id)?.has(src)) return map;
        return new Map(map).set(id, new Set(map.get(id)).add(src));
      }),
    [],
  );
  // The images as the photos show them: a broken ready one is an error, with Thử lại.
  const shownImages = useMemo(() => {
    if (!images || broken.size === 0) return images;
    let out = null;
    for (const [id, srcs] of broken) {
      const image = images[id];
      if (image?.status === 'ready' && srcs.has(image.src)) {
        out = out ?? { ...images };
        out[id] = { status: 'error', src: null };
      }
    }
    return out ?? images;
  }, [images, broken]);
  // Thử lại forgets what failed for that photo and asks the container, once per press.
  const retryPhoto = onRetryPhoto
    ? (id) => {
        setBroken((map) => {
          if (!map.has(id)) return map;
          const next = new Map(map);
          next.delete(id);
          return next;
        });
        onRetryPhoto(id);
      }
    : undefined;

  const shown = filter === 'chosen' ? previews.filter((p) => chosen.has(p.photoId)) : previews;
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  // Unticking under Đã chọn can empty the last page: stay on the last one that has photos.
  const current = Math.min(page, pages - 1);
  const onPage = shown.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const pageOf = (id) => Math.floor(shown.findIndex((p) => p.photoId === id) / PAGE_SIZE);
  const noneShown = ready && previews.length > 0 && shown.length === 0;

  // After the render without the unticked tile (no dependency list: it checks every render).
  useEffect(() => {
    const id = focusAfter.current;
    if (!id) return;
    focusAfter.current = null;
    gridRef.current?.querySelector(`input[data-photo-id="${CSS.escape(id)}"]`)?.focus();
  });

  useEffect(() => {
    if (!noneShown || !focusNone.current) return;
    focusNone.current = false;
    noneRef.current?.focus();
  }, [noneShown]);

  const openZoom = (id) => {
    setZoom({ id, from: id, key: Date.now() });
    setView('stack');
  };
  const exitStack = () => {
    const from = zoom?.from;
    setZoom(null);
    setView('grid');
    if (from && pageOf(from) >= 0) setPage(pageOf(from));
    if (from) {
      requestAnimationFrame(() => document.getElementById(ID.zoom(from))?.focus());
    }
  };

  // Save: why not, first that applies.
  let saveWhy = null;
  if (!onSave) saveWhy = 'Chức năng lưu chưa sẵn sàng.';
  else if (blocked) saveWhy = blocked;
  else if (saving) saveWhy = 'Đang lưu lựa chọn…';
  else if (ids.length === 0) saveWhy = EMPTY_CHOICE_MESSAGE;
  else if (invalidNotes) saveWhy = 'Ghi chú tối đa 500 ký tự.';
  else if (!dirty) saveWhy = 'Lựa chọn trên màn hình đã được lưu.';
  else if (limit !== null && ids.length > limit) saveWhy = overLimitMessage(limit);
  const canSave = saveWhy === null;

  // A live remaining attempt, as the server served it: resumed by its link, never by a new
  // POST and never expired by the browser's clock (a reload of the gallery decides).
  const paid = Boolean(gallery?.selection?.locked);
  const live = paid
    ? null
    : ((gallery?.remainingPayments ?? []).findLast(
        (p) => p?.type === 'remaining' && p.status === 'Chờ thanh toán' && PAYMENT_ID.test(p.id),
      ) ?? null);

  // Pay the 70%: the server's flag, and never with a draft that is not saved.
  const starting = pay?.status === 'starting' || pay?.status === 'choosing';
  let payWhy = null;
  if (live && dirty) payWhy = 'Lưu lựa chọn trước khi tiếp tục thanh toán 70%.';
  else if (live && saving) payWhy = 'Đang lưu lựa chọn…';
  else if (live) payWhy = null;
  else if (!gallery?.canPayRemaining)
    payWhy = gallery?.payRemainingNotice ?? 'Chưa thể thanh toán 70%.';
  else if (dirty) payWhy = 'Lưu lựa chọn trước khi thanh toán 70%.';
  else if (saving) payWhy = 'Đang lưu lựa chọn…';
  else if (payBooking?.status === 'loading') payWhy = 'Đang tải thông tin booking…';
  else if (payBooking?.status === 'error')
    payWhy = 'Chưa tải được thông tin booking để mở thanh toán.';
  else if (!onPayRemaining) payWhy = 'Chưa mở được thanh toán 70%.';
  else if (starting) payWhy = 'Đang mở thanh toán…';
  const canPay = payWhy === null;
  const liveWhy = 'Bạn đang có một giao dịch chờ thanh toán. Tiếp tục giao dịch đó.';
  const conflict = resumeOf(pay?.status === 'error' ? pay.error : null);
  const remaining = formatDong(gallery?.remaining);

  const header = (
    <header className="cu-g-head">
      {backLink}
      <h1 className="cu-title">{paid ? 'Ảnh đã chọn' : 'Chọn ảnh cần chỉnh'}</h1>
      {ready && (
        <p className="cu-lead cu-g-lead">
          Booking {gallery.bookingCode}, {gallery.package}.{' '}
          {limit !== null
            ? `Gói có ${limit} ảnh chỉnh, bạn chọn trong ${previews.length} ảnh xem trước.`
            : `Có ${previews.length} ảnh xem trước.`}
        </p>
      )}
    </header>
  );

  const messages = (where) => (
    <div className="cu-g-messages" data-where={where}>
      {overLimit && limit !== null && (
        <p id={where === 'aside' ? ID.over : undefined} className="cu-g-alert" role="alert">
          {overLimitMessage(limit)}
        </p>
      )}
      {(errors.general || errors.list) && (
        <div className="cu-g-alert" role="alert">
          <p>Chưa lưu được lựa chọn. Các ảnh bạn đang chọn vẫn được giữ.</p>
          {errors.list && <p>{errors.list}</p>}
          {errors.general && <p>{errors.general}</p>}
        </div>
      )}
      {errors.byPhoto.size > 0 && (
        <div className="cu-g-alert" role="alert">
          <p>Chưa lưu được lựa chọn. Các ảnh bạn đang chọn vẫn được giữ.</p>
          <ul className="cu-g-errors">
            {[...errors.byPhoto].map(([id, message]) => (
              <li key={id} id={where === 'aside' ? ID.photo(id) : undefined}>
                Ảnh {String((index.get(id) ?? 0) + 1).padStart(3, '0')}: {message}
              </li>
            ))}
          </ul>
        </div>
      )}
      {notice && (
        <p className="cu-g-alert" role="status">
          {notice}
        </p>
      )}
      {pay?.status === 'error' && pay.error && (
        <div className="cu-g-alert" role="alert">
          <p>{pay.error.message}</p>
          {conflict &&
            paymentLink?.(conflict, 'cu-g-alert-link', 'Tiếp tục giao dịch đang chờ thanh toán')}
        </div>
      )}
      {!live && gallery?.canPayRemaining && payBooking?.status === 'error' && (
        <div className="cu-g-alert" role="alert">
          <p>
            Chưa tải được thông tin booking để mở thanh toán. Các ảnh và ghi chú bạn đang chọn vẫn
            được giữ.
          </p>
          {payBooking.error?.message && <p>{payBooking.error.message}</p>}
          <button
            type="button"
            className="cu-button cu-button-outline"
            onClick={payBooking.onRetry}
          >
            Thử lại
          </button>
        </div>
      )}
    </div>
  );

  const count = ids.length;
  const saveButton = (whyId) => (
    <button
      type="button"
      className={`cu-button${dirty ? '' : ' cu-button-outline'} cu-button-block`}
      onClick={canSave ? onSave : undefined}
      disabled={!canSave}
      aria-describedby={whyId}
      aria-busy={saving || undefined}
    >
      {saving ? 'Đang lưu…' : 'Lưu lựa chọn'}
    </button>
  );
  const payButton = (whyId, short = false) =>
    live && paymentLink && !dirty && !saving ? (
      paymentLink(live.id, 'cu-button cu-button-block', 'Tiếp tục thanh toán')
    ) : live ? (
      <button type="button" className="cu-button cu-button-block" disabled aria-describedby={whyId}>
        Tiếp tục thanh toán
      </button>
    ) : (
      <button
        type="button"
        className="cu-button cu-button-block"
        onClick={canPay ? onPayRemaining : undefined}
        disabled={!canPay}
        data-pay-button
        aria-describedby={whyId}
        aria-busy={starting || undefined}
      >
        {remaining && !short ? `Thanh toán 70% (${remaining})` : 'Thanh toán 70%'}
      </button>
    );

  let body = null;
  if (ready && previews.length === 0) {
    body = (
      <section className="cu-g-empty" aria-labelledby={`${uid}-empty`}>
        <h2 id={`${uid}-empty`}>Chưa có ảnh xem trước</h2>
        <p className="cu-muted">
          Studio đăng ảnh xem trước lên booking sau buổi chụp. Khi có ảnh, bạn chọn ảnh cần chỉnh
          tại đây.
        </p>
        {gallery.payRemainingNotice && <p className="cu-muted">{gallery.payRemainingNotice}</p>}
        {progressLink}
      </section>
    );
  } else if (ready) {
    const left = limit === null ? null : limit - count;
    body = (
      <div className="cu-g-layout">
        <div className="cu-g-main" ref={gridRef}>
          {blocked && (
            <p id={ID.lock} className={`${paid ? 'cu-g-paid' : 'cu-callout'} cu-g-lock`}>
              {blocked}
            </p>
          )}
          <p id={ID.busy} className="cu-g-busy" role="status">
            {saving ? 'Đang lưu lựa chọn… Chưa đổi được ảnh trong lúc này.' : ''}
          </p>
          <div className="cu-g-tools">
            <div className="cu-g-filters" role="group" aria-label="Lọc ảnh">
              {[
                ['all', 'Tất cả', previews.length],
                ['chosen', 'Đã chọn', count],
              ].map(([key, label, n]) => (
                <button
                  key={key}
                  type="button"
                  className="cu-g-filter"
                  aria-pressed={filter === key}
                  onClick={() => {
                    setFilter(key);
                    setPage(0);
                  }}
                >
                  {label} <span className="cu-g-filter-count">{n}</span>
                </button>
              ))}
            </div>
            <div className="cu-g-views" role="group" aria-label="Kiểu xem">
              <button
                type="button"
                className="cu-g-view"
                aria-pressed={view === 'grid'}
                onClick={() => (view === 'grid' ? null : exitStack())}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <rect x="2" y="2" width="5" height="5" rx="1.2" />
                  <rect x="9" y="2" width="5" height="5" rx="1.2" />
                  <rect x="2" y="9" width="5" height="5" rx="1.2" />
                  <rect x="9" y="9" width="5" height="5" rx="1.2" />
                </svg>
                Lưới
              </button>
              <button
                type="button"
                className="cu-g-view"
                aria-pressed={view === 'stack'}
                onClick={() => setView('stack')}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <rect x="2" y="3" width="8" height="11" rx="1.5" />
                  <path d="M12 4.5 14 5.4 11.6 14" />
                </svg>
                Từng ảnh
              </button>
            </div>
          </div>

          {shown.length === 0 ? (
            <p ref={noneRef} tabIndex={-1} className="cu-dashed cu-g-none">
              Bạn chưa chọn ảnh nào.
            </p>
          ) : view === 'stack' ? (
            <PhotoStack
              key={zoom?.key ?? 'stack'}
              previews={shown}
              index={index}
              startId={zoom?.id}
              chosen={chosen}
              disabled={Boolean(blocked) || saving}
              describedBy={describedBy}
              photoErrors={errors.byPhoto}
              errorId={ID.photo}
              images={shownImages}
              onToggle={toggle}
              onNeedPhoto={onNeedPhoto}
              onBrokenPhoto={onBroken}
              onRetryPhoto={retryPhoto}
              onExit={exitStack}
              autoFocus={Boolean(zoom)}
            />
          ) : (
            <PhotoGrid
              previews={onPage}
              index={index}
              chosen={chosen}
              disabled={Boolean(blocked) || saving}
              describedBy={describedBy}
              photoErrors={errors.byPhoto}
              errorId={ID.photo}
              images={shownImages}
              onToggle={toggle}
              onNeedPhoto={onNeedPhoto}
              onBrokenPhoto={onBroken}
              onRetryPhoto={retryPhoto}
              onZoom={openZoom}
              zoomId={ID.zoom}
            />
          )}
          {view === 'grid' && pages > 1 && (
            <nav className="cu-g-pager" aria-label="Trang ảnh xem trước">
              <button
                type="button"
                className="cu-g-page"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              >
                Trang trước
              </button>
              <p aria-live="polite">
                Trang {current + 1}/{pages} · ảnh {current * PAGE_SIZE + 1}–
                {current * PAGE_SIZE + onPage.length} trong {shown.length}
              </p>
              <button
                type="button"
                className="cu-g-page"
                disabled={current === pages - 1}
                onClick={() => setPage(current + 1)}
              >
                Trang sau
              </button>
            </nav>
          )}

          {onNoteChange && (
            <CustomerPhotoNotes
              ids={ids}
              notes={draftNotes}
              onChange={onNoteChange}
              locked={blocked}
              saving={saving}
              error={save?.error}
            />
          )}
          <div ref={setBar} className={`cu-g-bar${barSticks ? '' : ' is-static'}`}>
            {messages('bar')}
            <div className="cu-g-bar-row">
              <p className="cu-g-bar-count">
                Đã chọn{' '}
                <strong>
                  <RollingNumber value={count} />
                  {limit !== null && `/${limit}`}
                </strong>
                {dirty && <span className="cu-g-dirty-dot"> Chưa lưu</span>}
              </p>
              <div className="cu-g-bar-action">
                {paid ? progressLink : dirty ? saveButton(ID.barWhy) : payButton(ID.barWhy, true)}
              </div>
            </div>
            <p id={ID.barWhy} className="cu-g-why">
              {paid ? null : dirty ? saveWhy : (payWhy ?? (live ? liveWhy : null))}
            </p>
          </div>
        </div>

        <aside className="cu-g-aside" aria-labelledby={`${uid}-count`}>
          <h2 id={`${uid}-count`} className="cu-label">
            Đã chọn
          </h2>
          <p className="cu-g-big" aria-live="polite">
            <RollingNumber value={count} />
            {limit !== null && `/${limit}`}
          </p>
          {limit !== null && (
            <>
              <span className="cu-g-meter" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (count / limit) * 100)}%` }} />
              </span>
              <p className="cu-muted">
                {left > 0 ? `Còn chọn được ${left} ảnh.` : 'Đã chọn đủ số ảnh của gói.'}
              </p>
            </>
          )}

          <div className="cu-g-saved">
            {dirty ? <p className="cu-g-dirty">Có thay đổi chưa lưu.</p> : null}
            <p className="cu-muted">
              {gallery.selection?.savedAt
                ? `Đã lưu${saved.length ? ` ${saved.length} ảnh` : ''} lúc ${formatDateTime(
                    gallery.selection.savedAt,
                  )}.`
                : 'Chưa lưu lựa chọn nào.'}
            </p>
          </div>

          {messages('aside')}

          <div className="cu-g-actions">
            {paid ? (
              <>
                <p className="cu-g-paid">
                  Đã thanh toán 70%. Lựa chọn đã được khóa để studio chỉnh ảnh.
                </p>
                {progressLink}
              </>
            ) : (
              <>
                {saveButton(ID.saveWhy)}
                <p id={ID.saveWhy} className="cu-g-why">
                  {saveWhy ?? 'Lưu để studio biết bạn chọn ảnh nào.'}
                </p>
                {remaining && (
                  <p className="cu-g-money">
                    <span className="cu-muted">Còn lại 70%</span>
                    <strong>{remaining}</strong>
                  </p>
                )}
                {payButton(ID.payWhy)}
                <p id={ID.payWhy} className="cu-g-why">
                  {payWhy ??
                    (live ? liveWhy : 'Bạn vẫn đổi được lựa chọn cho tới khi thanh toán 70%.')}
                </p>
              </>
            )}
          </div>
          <p className="cu-g-foot cu-muted">
            Đây là ảnh xem trước dung lượng thấp, file chỉnh sẽ có chất lượng đầy đủ.
          </p>
        </aside>
      </div>
    );
  }

  return (
    <div className="cu-g" ref={rootRef}>
      {header}
      <AsyncView
        status={status}
        error={error}
        onRetry={onRetry}
        loadingView={<SkeletonGrid />}
        loadingMessage="Đang tải ảnh xem trước…"
      >
        {body}
      </AsyncView>
    </div>
  );
}
