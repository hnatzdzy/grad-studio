import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import { usePreviewQueue } from '../../components/staff/usePreviewQueue.js';
import { useStaffJob } from '../../components/staff/useStaffData.js';
import {
  ForeignJobHelp,
  jobLink,
  formatDay,
  MissingJob,
  StaffFrame,
  StaffPhotos,
  StaffStatus,
} from '../../components/staff/StaffParts.jsx';

export default function PreviewUploadPage() {
  const { jobId = '' } = useParams();
  const state = useStaffJob(jobId);
  const queue = usePreviewQueue(jobId, state.reload);
  const job = state.data?.job;
  const input = useRef(null);
  const success = useRef(null);
  const sendButton = useRef(null);
  const busy = queue.busy;
  const problem = queue.problem;
  const current = { saved: queue.saved, checking: queue.checking };
  const action = { error: queue.error, busy };
  const canUpload = job?.type === 'shoot' && job.previews?.canUpload;
  useEffect(() => {
    if (queue.saved && state.status === 'ready') success.current?.focus({ preventScroll: true });
  }, [queue.saved, state.status]);
  function choose(event) {
    queue.choose([...event.target.files]);
    if (input.current) input.current.value = '';
  }
  function submit(event) {
    event.preventDefault();
    if (!busy && canUpload && !queue.confirm()) input.current?.focus();
  }

  return (
    <StaffFrame
      back
      title={'Đăng ảnh xem trước' + (job ? ' ' + job.bookingCode : '')}
      description={
        job
          ? `${job.customerName}, ${job.package}${job.start ? ', chụp ' + formatDay(job.start) : ''}.`
          : 'Ảnh xem trước của booking được giao.'
      }
    >
      {queue.confirming && (
        <Modal
          title="Gửi ảnh cho khách chọn?"
          description={`${queue.items.length} ảnh mới sẽ được gửi cho booking ${job?.bookingCode}.`}
          busy={busy}
          returnFocus={sendButton}
          onClose={queue.close}
        >
          <p>Khách sẽ xem được ảnh sau khi gửi thành công.</p>
          {busy && <p role="status">Đã gửi {queue.sent} ảnh, đang gửi tiếp…</p>}
          <div className="staff-actions">
            <button
              type="button"
              className="button button-secondary"
              disabled={busy}
              onClick={queue.close}
            >
              Chưa gửi
            </button>
            <button
              type="button"
              className="button"
              disabled={busy || !canUpload}
              onClick={queue.send}
            >
              {busy ? 'Đang gửi ảnh…' : 'Gửi cho khách'}
            </button>
          </div>
        </Modal>
      )}
      <ForeignJobHelp error={state.error} />
      {action.error && (
        <p className="staff-notice is-danger" role="alert">
          {action.error.message}
        </p>
      )}
      {current?.saved && (
        <p className="staff-notice is-success" role="status" tabIndex={-1} ref={success}>
          {current.saved}
        </p>
      )}
      {queue.sent > 0 && !busy && !queue.saved && (
        <p className="staff-notice" role="status">
          Đã gửi thành công {queue.sent} ảnh. Kiểm tra các ảnh còn lại trước khi gửi tiếp.
        </p>
      )}
      {!state.valid ? (
        <MissingJob />
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingMessage="Đang tải việc và ảnh xem trước…"
          isEmpty={state.status === 'ready' && !job}
          emptyMessage="Chưa có dữ liệu công việc."
        >
          {job && (
            <>
              {job.type !== 'shoot' ? (
                <p className="staff-notice">
                  Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước. Việc này không phải
                  việc chụp ảnh.
                </p>
              ) : (
                <div className="staff-columns staff-upload-layout">
                  <div className="staff-stack">
                    <section className="staff-stack" aria-label="Đăng ảnh">
                      <p id="staff-upload-permission" className="staff-notice">
                        {job.previews.notice ||
                          'Chỉ đăng ảnh xem trước JPEG hoặc PNG, tối đa 2 MiB mỗi ảnh.'}
                      </p>
                      <form
                        id="staff-upload-form"
                        className="staff-stack staff-drop-zone"
                        noValidate
                        onSubmit={submit}
                        onDragOver={(event) => {
                          if (canUpload && !busy) event.preventDefault();
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          if (canUpload && !busy)
                            choose({ target: { files: event.dataTransfer.files } });
                        }}
                      >
                        <h2>Kéo ảnh vào đây hoặc chọn từ máy</h2>
                        <Field
                          ref={input}
                          id="staff-upload-photo"
                          label="Ảnh xem trước"
                          type="file"
                          multiple
                          className="staff-upload-input"
                          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                          hint="Chọn nhiều ảnh JPEG hoặc PNG, tối đa 2 MiB mỗi ảnh. Xem lại ảnh bên dưới trước khi gửi."
                          error={problem}
                          disabled={busy || !canUpload}
                          onChange={choose}
                        />
                        {current?.checking && <p role="status">Đang kiểm tra ảnh…</p>}
                        {action.busy && (
                          <p role="status">Đang gửi ảnh, vui lòng chờ kết quả từ studio…</p>
                        )}
                      </form>
                    </section>
                    {queue.items.length > 0 && (
                      <section className="staff-stack staff-upload-gallery">
                        <div className="staff-row">
                          <h2 className="staff-label">Ảnh mới chưa gửi ({queue.items.length})</h2>
                          <button
                            className="button button-secondary"
                            type="button"
                            disabled={busy || !queue.items.some((item) => item.selected)}
                            onClick={queue.removeSelected}
                          >
                            Bỏ ảnh đã chọn
                          </button>
                        </div>
                        <ul className="staff-photos staff-draft-photos">
                          {queue.items.map((item) => (
                            <li key={item.id} className="staff-photo">
                              <label className="staff-draft-tile" htmlFor={'draft-' + item.id}>
                                <input
                                  id={'draft-' + item.id}
                                  type="checkbox"
                                  checked={item.selected}
                                  disabled={busy}
                                  onChange={() => queue.toggle(item.id)}
                                  aria-label={'Chọn ' + item.file.name + ' để bỏ'}
                                />
                                {item.src && (
                                  <img src={item.src} alt={'Xem trước ' + item.file.name} />
                                )}
                                <span className="staff-small staff-file-name">
                                  {item.file.name}
                                </span>
                              </label>
                              {item.problem && (
                                <p className="field-error" role="alert">
                                  {item.problem}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                    <section className="staff-stack staff-upload-gallery">
                      <h2 className="staff-label">Ảnh đã gửi ({job.previews.photos.length})</h2>
                      <StaffPhotos
                        jobId={jobId}
                        photos={job.previews.photos}
                        emptyMessage="Chưa có ảnh xem trước. Chọn ảnh và đăng để bắt đầu."
                      />
                    </section>
                  </div>
                  <aside className="staff-card">
                    <h2 className="staff-label">Tóm tắt</h2>
                    <p className="staff-time">{job.previews.photos.length} ảnh xem trước</p>
                    <p>{queue.items.length} ảnh mới chờ gửi</p>
                    <StaffStatus>{job.status}</StaffStatus>
                    <button
                      className="button"
                      type="submit"
                      ref={sendButton}
                      form="staff-upload-form"
                      disabled={busy || !canUpload}
                      aria-describedby="staff-upload-permission"
                    >
                      {action.busy ? 'Đang gửi ảnh…' : 'Gửi cho khách chọn'}
                    </button>
                    <p className="staff-small">Ảnh mới chỉ được tải lên khi bạn xác nhận gửi.</p>
                    <Link className="staff-back" to={jobLink(jobId)}>
                      Chi tiết công việc →
                    </Link>
                  </aside>
                </div>
              )}
            </>
          )}
        </AsyncView>
      )}
    </StaffFrame>
  );
}
