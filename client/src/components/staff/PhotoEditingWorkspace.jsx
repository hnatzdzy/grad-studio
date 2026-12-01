import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { reportPhotoEditing, updatePhotoEditing } from '../../api/staffJobs.js';
import AsyncView from '../AsyncView.jsx';
import Modal from '../Modal.jsx';
import {
  ForeignJobHelp,
  formatDay,
  MissingJob,
  StaffFrame,
  StaffPhotos,
  StaffStatus,
} from './StaffParts.jsx';

const statuses = ['Chưa chỉnh', 'Đang chỉnh', 'Đã xong'];
const emptyCounts = { total: 0, pending: 0, inProgress: 0, done: 0 };

export default function PhotoEditingWorkspace({ jobId, state, action }) {
  const { user } = useAuth();
  const { key } = useLocation();
  const source = state.data?.job;
  const [answer, setAnswer] = useState(null);
  const [choice, setChoice] = useState(null);
  const [draft, setDraft] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const returnFocus = useRef(null);
  const success = useRef(null);
  const dateInput = useRef(null);
  const current = (value) => value?.jobId === jobId && value?.user === user && value?.key === key;
  const scoped = (value) => ({ ...value, jobId, user, key });
  const job = current(answer) && answer.source === source ? answer.job : source;
  const editing = job?.editing;
  const rows = editing?.photos ?? [];
  const counts = editing?.counts ?? emptyCounts;
  const filter = current(choice) ? choice.filter : 'all';
  const selected = (current(choice) ? choice.selected : []).filter((id) =>
    rows.some((row) => row.photoId === id),
  );
  const metadata = current(draft) ? draft : null;
  const message = current(feedback) ? feedback.message : null;
  const busy = action.busy;
  const editable = Boolean(editing?.canUpdate && rows.length && !busy);
  const visible = rows.filter((row) => filter === 'all' || row.status === filter);
  const photos = visible
    .map((row) => job.selectedPhotos.find((photo) => photo.photoId === row.photoId))
    .filter(Boolean);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type) => parts.find((entry) => entry.type === type)?.value;
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  const overdue = editing?.dueDate && editing.dueDate < today && !editing.reportedAt;

  useEffect(() => {
    if (message) success.current?.focus({ preventScroll: true });
  }, [message]);

  function setSelection(next, nextFilter = filter) {
    setChoice(scoped({ filter: nextFilter, selected: next }));
  }
  function toggle(id) {
    if (editable)
      setSelection(
        selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id],
      );
  }
  function openMetadata(kind, event, photoId) {
    if (!editable) return;
    returnFocus.current = event.currentTarget;
    action.clearError();
    setDraft(
      scoped({
        kind,
        photoId,
        version: editing.version,
        value:
          kind === 'due'
            ? (editing.dueDate ?? '')
            : (rows.find((row) => row.photoId === photoId)?.note ?? ''),
        problem: null,
      }),
    );
  }
  function refreshMetadata() {
    if (!metadata || !editing) return;
    action.clearError();
    setDraft(
      scoped({
        ...metadata,
        version: editing.version,
        value:
          metadata.kind === 'due'
            ? (editing.dueDate ?? '')
            : (rows.find((row) => row.photoId === metadata.photoId)?.note ?? ''),
        problem: null,
      }),
    );
  }
  function closeMetadata() {
    if (busy) return;
    const openerId =
      metadata?.kind === 'due' ? 'staff-edit-due-button' : 'staff-edit-note-' + metadata?.photoId;
    setDraft(null);
    // A conflict reload replaces the old opener while the dialog remains mounted.
    requestAnimationFrame(() => document.getElementById(openerId)?.focus());
  }
  function accepted(updated, text) {
    setAnswer(scoped({ source, job: updated }));
    setSelection([]);
    setDraft(null);
    setFeedback(scoped({ message: text }));
  }
  function reloadEditing() {
    setSelection([]);
    state.reload();
  }
  function mutate(body, text) {
    if (!editable) return;
    action.clearError();
    setFeedback(null);
    action.run(
      (signal) => updatePhotoEditing(jobId, body, signal),
      ({ job: updated }) => accepted(updated, text),
      reloadEditing,
    );
  }
  function cycle(row) {
    const next = statuses[(statuses.indexOf(row.status) + 1) % statuses.length];
    mutate(
      { version: editing.version, changes: [{ photoId: row.photoId, status: next }] },
      `Đã lưu ${row.photoId}: ${next}.`,
    );
  }
  function finishSelected() {
    if (selected.length)
      mutate(
        {
          version: editing.version,
          changes: selected.map((photoId) => ({ photoId, status: 'Đã xong' })),
        },
        `Đã đánh dấu xong ${selected.length} ảnh.`,
      );
  }
  function saveMetadata(event) {
    event.preventDefault();
    if (!metadata || !editable) return;
    let problem = null;
    if (metadata.kind === 'note' && metadata.value.length > 500)
      problem = 'Ghi chú tối đa 500 ký tự.';
    if (metadata.kind === 'due' && dateInput.current?.validity.badInput)
      problem = 'Nhập ngày hợp lệ hoặc để trống.';
    if (problem) {
      setDraft(scoped({ ...metadata, problem }));
      return;
    }
    const body =
      metadata.kind === 'due'
        ? { version: metadata.version, dueDate: metadata.value || null }
        : {
            version: metadata.version,
            changes: [{ photoId: metadata.photoId, note: metadata.value }],
          };
    mutate(body, metadata.kind === 'due' ? 'Đã lưu hạn hoàn thiện.' : 'Đã lưu ghi chú.');
  }
  function report() {
    if (!editable || !editing.canReport || editing.reportedAt) return;
    action.clearError();
    setFeedback(null);
    action.run(
      (signal) => reportPhotoEditing(jobId, editing.version, signal),
      ({ job: updated }) => accepted(updated, 'Đã báo Admin chỉnh ảnh xong.'),
      reloadEditing,
    );
  }
  const metadataError =
    metadata?.problem ||
    action.error?.fields?.[metadata?.kind === 'due' ? 'dueDate' : 'changes[0].note'];
  const tabs = [
    ['all', 'Tất cả', counts.total],
    ['Chưa chỉnh', 'Chưa chỉnh', counts.pending],
    ['Đang chỉnh', 'Đang chỉnh', counts.inProgress],
    ['Đã xong', 'Đã xong', counts.done],
  ];

  return (
    <StaffFrame
      back
      title={job ? `Chỉnh ảnh ${job.bookingCode}` : 'Chỉnh ảnh'}
      description={
        job
          ? `${job.customerName}, ${job.package}${editing?.shootStart ? ', chụp ' + formatDay(editing.shootStart) : ''}.`
          : null
      }
    >
      <ForeignJobHelp error={state.error} />
      {message && (
        <p className="staff-notice is-success" role="status" tabIndex={-1} ref={success}>
          {message}
        </p>
      )}
      {action.error && !metadata && (
        <p className="staff-notice is-danger" role="alert">
          {action.error.message}
        </p>
      )}
      {metadata && (
        <Modal
          title={metadata.kind === 'due' ? 'Hạn hoàn thiện' : 'Ghi chú nội bộ'}
          description={
            metadata.kind === 'note'
              ? metadata.photoId
              : 'Hạn nội bộ của công việc, có thể để trống.'
          }
          busy={busy}
          returnFocus={returnFocus}
          onClose={closeMetadata}
        >
          {action.error && (
            <p className="staff-notice is-danger" role="alert">
              {action.error.message}
            </p>
          )}
          <form className="staff-stack" noValidate onSubmit={saveMetadata}>
            <div className="field">
              <label htmlFor="staff-edit-metadata">
                {metadata.kind === 'due' ? 'Ngày hoàn thiện' : 'Ghi chú'}
              </label>
              {metadata.kind === 'due' ? (
                <input
                  id="staff-edit-metadata"
                  ref={dateInput}
                  type="date"
                  value={metadata.value}
                  disabled={busy}
                  aria-invalid={metadataError ? 'true' : undefined}
                  aria-describedby={metadataError ? 'staff-edit-metadata-error' : undefined}
                  onChange={(event) =>
                    setDraft(scoped({ ...metadata, value: event.target.value, problem: null }))
                  }
                />
              ) : (
                <textarea
                  id="staff-edit-metadata"
                  rows={4}
                  maxLength={500}
                  value={metadata.value}
                  disabled={busy}
                  aria-invalid={metadataError ? 'true' : undefined}
                  aria-describedby={metadataError ? 'staff-edit-metadata-error' : undefined}
                  onChange={(event) =>
                    setDraft(scoped({ ...metadata, value: event.target.value, problem: null }))
                  }
                />
              )}
              {metadataError && (
                <p className="field-error" id="staff-edit-metadata-error">
                  {metadataError}
                </p>
              )}
            </div>
            {action.error?.status === 409 && (
              <button
                className="button button-secondary"
                type="button"
                disabled={busy || !editing}
                onClick={refreshMetadata}
              >
                Tải giá trị mới nhất
              </button>
            )}
            <div className="staff-actions">
              <button
                type="button"
                className="button button-secondary"
                disabled={busy}
                onClick={closeMetadata}
              >
                Hủy
              </button>
              <button className="button" type="submit" disabled={!editable}>
                {busy ? 'Đang lưu…' : 'Lưu'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {!state.valid ? (
        <MissingJob />
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingMessage="Đang tải ảnh cần chỉnh…"
          isEmpty={state.status === 'ready' && !job}
          emptyMessage="Chưa có dữ liệu công việc."
        >
          {job && editing && (
            <div className="staff-columns staff-editor-layout staff-edit-workspace">
              <div className="staff-stack">
                {!!rows.length && (
                  <>
                    <div
                      className="staff-edit-filters"
                      role="group"
                      aria-label="Lọc ảnh theo trạng thái chỉnh"
                    >
                      {tabs.map(([value, label, count]) => (
                        <button
                          type="button"
                          key={value}
                          aria-pressed={filter === value}
                          disabled={busy}
                          onClick={() => setSelection([], value)}
                        >
                          {label} ({count})
                        </button>
                      ))}
                    </div>
                    <div className="staff-card staff-row staff-edit-toolbar">
                      <p className="staff-small">
                        {selected.length
                          ? `Đã chọn ${selected.length} ảnh`
                          : 'Bấm trạng thái trên ảnh để cập nhật, hoặc chọn nhiều ảnh.'}
                      </p>
                      <div className="staff-actions">
                        {selected.length ? (
                          <>
                            <button
                              type="button"
                              className="button button-secondary"
                              disabled={busy}
                              onClick={() => setSelection([])}
                            >
                              Bỏ chọn
                            </button>
                            <button
                              type="button"
                              className="button"
                              disabled={!editable}
                              onClick={finishSelected}
                            >
                              Đánh dấu đã xong
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="button button-secondary"
                            disabled={!editable || !visible.some((row) => row.status !== 'Đã xong')}
                            onClick={() =>
                              setSelection(
                                visible
                                  .filter((row) => row.status !== 'Đã xong')
                                  .map((row) => row.photoId),
                              )
                            }
                          >
                            Chọn {visible.filter((row) => row.status !== 'Đã xong').length} ảnh chưa
                            xong
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
                <section className="staff-stack staff-editor-gallery">
                  <h2 className="staff-label">
                    Ảnh khách chọn ({visible.length}/{counts.total})
                  </h2>
                  <StaffPhotos
                    jobId={jobId}
                    photos={photos}
                    emptyMessage={
                      !rows.length
                        ? 'Chưa có ảnh trong lựa chọn được lưu.'
                        : 'Không có ảnh ở trạng thái này.'
                    }
                    renderControls={(photo) => {
                      const row = rows.find((item) => item.photoId === photo.photoId);
                      return (
                        <div className="staff-edit-photo-controls">
                          <label className="staff-edit-select" htmlFor={'select-' + photo.photoId}>
                            <input
                              id={'select-' + photo.photoId}
                              type="checkbox"
                              aria-labelledby={'staff-photo-label-' + photo.photoId}
                              checked={selected.includes(photo.photoId)}
                              disabled={!editable}
                              onChange={() => toggle(photo.photoId)}
                            />
                            <span className="cu-visually-hidden">Chọn {photo.photoId}</span>
                          </label>
                          {row.note && <p className="staff-edit-note">{row.note}</p>}
                          <button
                            id={'staff-edit-note-' + photo.photoId}
                            className="staff-back staff-edit-note-button"
                            type="button"
                            disabled={!editable}
                            onClick={(event) => openMetadata('note', event, photo.photoId)}
                          >
                            {row.note ? 'Sửa ghi chú' : 'Thêm ghi chú'}
                          </button>
                          <button
                            className="button button-secondary staff-edit-status"
                            data-photo-status={row.status}
                            type="button"
                            disabled={!editable}
                            aria-label={`Trạng thái ${photo.photoId}: ${row.status}`}
                            aria-describedby={!editing.canUpdate ? 'staff-edit-lock' : undefined}
                            onClick={() => cycle(row)}
                          >
                            {row.status}
                          </button>
                        </div>
                      );
                    }}
                  />
                  {!!rows.length && !visible.length && (
                    <button
                      className="staff-back"
                      type="button"
                      onClick={() => setSelection([], 'all')}
                    >
                      Xem tất cả {counts.total} ảnh
                    </button>
                  )}
                </section>
              </div>
              <aside className="staff-card staff-edit-summary">
                <h2 className="staff-label">
                  {editing.reportedAt ? 'Đã báo hoàn thiện' : 'Tóm tắt'}
                </h2>
                {rows.length ? (
                  <>
                    <p className="staff-time">
                      Đã xong {counts.done}/{counts.total} ảnh
                    </p>
                    <progress
                      className="staff-edit-progress"
                      aria-label="Tiến độ chỉnh ảnh"
                      value={counts.done}
                      max={Math.max(1, counts.total)}
                    />
                  </>
                ) : (
                  <p>Chưa có dữ liệu ảnh cần chỉnh.</p>
                )}
                <StaffStatus>{job.status}</StaffStatus>
                <dl className="staff-facts">
                  <div>
                    <dt>Khách đã chọn</dt>
                    <dd>
                      {counts.total}
                      {editing.photoLimit !== null ? `/${editing.photoLimit}` : ''} ảnh
                    </dd>
                  </div>
                  <div>
                    <dt>Lưu lựa chọn</dt>
                    <dd>
                      {job.selection?.savedAt ? formatDay(job.selection.savedAt) : 'Chưa lưu'}
                    </dd>
                  </div>
                  <div>
                    <dt>Hạn hoàn thiện</dt>
                    <dd>
                      {editing.dueDate
                        ? new Intl.DateTimeFormat('vi-VN').format(
                            new Date(editing.dueDate + 'T12:00:00+07:00'),
                          )
                        : 'Chưa đặt hạn'}
                    </dd>
                  </div>
                </dl>
                {overdue && (
                  <p className="staff-notice" role="status">
                    Đã qua hạn hoàn thiện.
                  </p>
                )}
                <button
                  id="staff-edit-due-button"
                  type="button"
                  className="staff-back staff-edit-note-button"
                  disabled={!editable}
                  onClick={(event) => openMetadata('due', event)}
                >
                  {editing.dueDate ? 'Sửa hạn hoàn thiện' : 'Đặt hạn hoàn thiện'}
                </button>
                <p className="staff-small">Admin sẽ gắn link ảnh cuối cho khách trong booking.</p>
                {editing.reportedAt && (
                  <p className="staff-notice is-success" role="status">
                    Đã báo Admin ngày {formatDay(editing.reportedAt)}, lúc{' '}
                    {new Intl.DateTimeFormat('vi-VN', {
                      timeZone: 'Asia/Ho_Chi_Minh',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    }).format(new Date(editing.reportedAt))}
                    .
                  </p>
                )}
                <button
                  className="button"
                  type="button"
                  disabled={!editable || !editing.canReport || Boolean(editing.reportedAt)}
                  aria-describedby="staff-edit-lock"
                  onClick={report}
                >
                  {busy
                    ? 'Đang lưu…'
                    : editing.reportedAt
                      ? 'Đã báo Admin'
                      : 'Báo Admin đã chỉnh xong'}
                </button>
                <p id="staff-edit-lock" className="staff-small">
                  {editing.updateNotice ||
                    (!editing.canReport
                      ? editing.reportNotice
                      : editing.reportedAt
                        ? 'Có thể cập nhật lại trước khi Admin gắn link cuối.'
                        : 'Tất cả ảnh đã xong, có thể báo Admin.')}
                </p>
                {busy && <p role="status">Đang lưu tiến độ…</p>}
              </aside>
            </div>
          )}
        </AsyncView>
      )}
    </StaffFrame>
  );
}
