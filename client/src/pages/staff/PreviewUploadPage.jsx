import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { uploadStaffPreview, validatePreview } from '../../api/staffJobs.js';
import AsyncView from '../../components/AsyncView.jsx';
import Field from '../../components/Field.jsx';
import { useViewToken } from '../../components/customer/useViewToken.js';
import { useStaffAction, useStaffJob } from '../../components/staff/useStaffData.js';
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
  const { user } = useAuth();
  const { key } = useLocation();
  const view = useViewToken(key + jobId);
  const state = useStaffJob(jobId);
  const action = useStaffAction(jobId);
  const job = state.data?.job;
  const [draft, setDraft] = useState(null);
  const input = useRef(null);
  const success = useRef(null);
  const validation = useRef(0);
  useEffect(
    () => () => {
      validation.current += 1;
    },
    [jobId, key, user],
  );
  const current = draft?.id === jobId && draft?.user === user && draft?.key === key ? draft : null;
  const apiFieldError =
    action.error?.fields?.photo ??
    (action.error?.details?.field === 'photo' ? action.error.message : null);
  const problem =
    current?.problem ||
    (apiFieldError &&
      (apiFieldError === action.error.message
        ? apiFieldError
        : `${action.error.message} ${apiFieldError}`));
  const busy = action.busy || current?.checking;
  const canUpload = job?.type === 'shoot' && job.previews?.canUpload;
  useEffect(() => {
    if (current?.saved && state.status === 'ready') success.current?.focus({ preventScroll: true });
  }, [current?.saved, state.status]);

  async function choose(event) {
    action.clearError();
    const files = [...event.target.files];
    const file = files[0] ?? null;
    const ticket = ++validation.current;
    const claim = view.capture();
    setDraft({ id: jobId, user, key, file, checking: true });
    let message;
    try {
      message = files.length > 1 ? 'Mỗi lần chỉ đăng một ảnh.' : await validatePreview(file);
    } catch {
      message = 'Không đọc được ảnh. Vui lòng chọn lại tệp.';
    }
    if (validation.current === ticket && view.isCurrent(claim))
      setDraft({ id: jobId, user, key, file, problem: message, checking: false });
  }

  function submit(event) {
    event.preventDefault();
    if (busy || !canUpload) return;
    if (!current?.file || current.problem) {
      setDraft({
        id: jobId,
        user,
        key,
        file: current?.file,
        problem: current?.problem || 'Chọn một ảnh JPEG hoặc PNG.',
      });
      input.current?.focus();
      return;
    }
    action.run(
      (signal) => uploadStaffPreview(jobId, current.file, signal),
      ({ photo }) => {
        setDraft({ id: jobId, user, key, file: null, saved: `Đã đăng ảnh ${photo.photoId}.` });
        if (input.current) input.current.value = '';
        state.reload();
      },
      state.reload,
    );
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
                          className="staff-upload-input"
                          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                          hint="Mỗi lần đăng một ảnh JPEG hoặc PNG, tối đa 2 MiB."
                          error={problem}
                          disabled={busy || !canUpload}
                          onChange={choose}
                        />
                        {current?.file && (
                          <p className="staff-small staff-file-name">
                            Ảnh đã chọn: {current.file.name},{' '}
                            {new Intl.NumberFormat('vi-VN').format(current.file.size)} byte.
                          </p>
                        )}
                        {current?.checking && <p role="status">Đang kiểm tra ảnh…</p>}
                        {action.busy && (
                          <p role="status">Đang gửi ảnh, vui lòng chờ kết quả từ studio…</p>
                        )}
                      </form>
                    </section>
                    <section className="staff-stack staff-upload-gallery">
                      <h2 className="staff-label">Ảnh xem trước ({job.previews.photos.length})</h2>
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
                    <StaffStatus>{job.status}</StaffStatus>
                    <button
                      className="button"
                      type="submit"
                      form="staff-upload-form"
                      disabled={busy || !canUpload}
                      aria-describedby="staff-upload-permission"
                    >
                      {action.busy ? 'Đang đăng ảnh…' : 'Đăng ảnh'}
                    </button>
                    <p className="staff-small">Ảnh đăng thành công sẽ hiện để khách chọn.</p>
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
