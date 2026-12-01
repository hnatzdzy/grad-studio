import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { setStaffJobStatus } from '../../api/staffJobs.js';
import AsyncView from '../../components/AsyncView.jsx';
import Select from '../../components/Select.jsx';
import { useStaffAction, useStaffJob } from '../../components/staff/useStaffData.js';
import {
  formatDay,
  ForeignJobHelp,
  JobFacts,
  JOB_STATUSES,
  JOB_TYPES,
  MissingJob,
  StaffFrame,
  StaffPhotos,
  StaffStatus,
  uploadLink,
} from '../../components/staff/StaffParts.jsx';

export default function JobDetailPage() {
  const { jobId = '' } = useParams();
  const { user } = useAuth();
  const state = useStaffJob(jobId);
  const action = useStaffAction(jobId);
  const job = state.data?.job;
  const editor = job?.type === 'edit';
  const [draft, setDraft] = useState(null);
  const current = draft?.id === jobId && draft?.user === user ? draft : null;
  const value = job?.allowedStatuses.includes(current?.value) ? current.value : '';
  const error = current?.problem || action.error?.fields?.status;
  const saved = current?.saved;
  const success = useRef(null);
  useEffect(() => {
    if (saved && state.status === 'ready') success.current?.focus({ preventScroll: true });
  }, [saved, state.status]);

  function submit(event) {
    event.preventDefault();
    if (!job || action.busy || job.readOnly) return;
    const next = event.nativeEvent.submitter?.value || value;
    if (!next || !job.allowedStatuses.includes(next)) {
      setDraft({ id: jobId, user, value, problem: 'Chọn trạng thái được phép trước khi lưu.' });
      document.getElementById('staff-next-status')?.focus();
      return;
    }
    action.run(
      (signal) => setStaffJobStatus(jobId, next, signal),
      ({ job: updated }) => {
        setDraft({ id: jobId, user, value: '', saved: `Đã lưu trạng thái ${updated.status}.` });
        state.reload();
      },
      state.reload,
    );
  }

  return (
    <StaffFrame
      back
      title={editor ? `Chỉnh ảnh ${job.bookingCode}` : 'Chi tiết công việc'}
      description={
        editor
          ? `${job.customerName}, ${job.package}, ${job.selectedPhotos?.length ?? 0} ảnh khách đã chọn.`
          : 'Lịch, yêu cầu và thao tác dành cho việc bạn được giao.'
      }
    >
      <ForeignJobHelp error={state.error} />
      {action.error && (
        <p className="staff-notice is-danger" role="alert" id="staff-status-api-error">
          {action.error.message}
        </p>
      )}
      {saved && (
        <p ref={success} className="staff-notice is-success" role="status" tabIndex={-1}>
          {saved}
        </p>
      )}
      {!state.valid ? (
        <MissingJob />
      ) : (
        <AsyncView
          {...state}
          onRetry={state.reload}
          loadingMessage="Đang tải công việc…"
          isEmpty={state.status === 'ready' && !job}
          emptyMessage="Chưa có dữ liệu công việc."
        >
          {job && (
            <>
              {!editor && (
                <>
                  <div className="staff-row">
                    <h2>
                      {JOB_TYPES[job.type]} {job.bookingCode}
                    </h2>
                    <StaffStatus>{job.status}</StaffStatus>
                  </div>
                  <ol className="staff-progress" aria-label="Trạng thái công việc">
                    {JOB_STATUSES.map((s) => (
                      <li key={s} aria-current={s === job.status ? 'step' : undefined}>
                        {s}
                        {s === job.status && <span className="visually-hidden">, hiện tại</span>}
                      </li>
                    ))}
                  </ol>
                </>
              )}
              <div className={`staff-columns${editor ? ' staff-editor-layout' : ''}`}>
                <div className="staff-stack">
                  {!editor && (
                    <>
                      <section className="staff-card">
                        <h2 className="staff-label">Việc của bạn</h2>
                        <JobFacts job={job} />
                      </section>
                      <section className="staff-card">
                        <h2 className="staff-label">Khách và yêu cầu</h2>
                        <p className="staff-time">{job.customerName}</p>
                        <p>{job.shootType}</p>
                        <p>{job.package}</p>
                        <p className="staff-small">
                          Dịch vụ thêm:{' '}
                          {job.extras.length
                            ? job.extras.join(', ')
                            : 'Không có dịch vụ thêm được ghi nhận.'}
                        </p>
                      </section>
                    </>
                  )}
                  {job.type === 'edit' && (
                    <section className="staff-stack staff-editor-gallery">
                      <h2 className="staff-label">
                        Ảnh khách chọn ({job.selectedPhotos?.length ?? 0})
                      </h2>
                      <p className="staff-small">
                        {job.selection?.savedAt
                          ? `Lựa chọn lưu ngày ${formatDay(job.selection.savedAt)}. ${job.selection.locked ? 'Lựa chọn đã khóa.' : 'Lựa chọn còn có thể thay đổi.'}`
                          : 'Khách chưa lưu lựa chọn ảnh.'}
                      </p>
                      <StaffPhotos
                        jobId={jobId}
                        photos={job.selectedPhotos ?? []}
                        emptyMessage="Chưa có ảnh trong lựa chọn được lưu."
                      />
                    </section>
                  )}
                </div>
                <section className="staff-card">
                  <h2 className={editor ? 'staff-label' : undefined}>
                    {editor ? 'Tóm tắt' : 'Cập nhật trạng thái'}
                  </h2>
                  {editor && (
                    <>
                      <p className="staff-time">
                        {job.selectedPhotos?.length ?? 0} ảnh khách đã chọn
                      </p>
                      <StaffStatus>{job.status}</StaffStatus>
                      <p className="staff-small">
                        Admin gắn link ảnh cuối sau khi công việc hoàn thành.
                      </p>
                    </>
                  )}
                  <p
                    id="staff-status-notice"
                    className={editor && !job.notice ? 'staff-small' : 'staff-notice'}
                  >
                    {job.notice ||
                      (editor
                        ? 'Trạng thái áp dụng cho toàn bộ công việc.'
                        : job.allowedStatuses.length
                          ? 'Chọn trạng thái mới theo công việc thực tế. Trạng thái booking do hệ thống quản lý.'
                          : 'Hiện chưa có trạng thái mới được phép.')}
                  </p>
                  <form noValidate onSubmit={submit} className="staff-stack">
                    <div className="field">
                      <label htmlFor="staff-next-status">Trạng thái mới</label>
                      <Select
                        id="staff-next-status"
                        value={value}
                        disabled={action.busy || job.readOnly || !job.allowedStatuses.length}
                        aria-invalid={error ? 'true' : undefined}
                        aria-describedby={[
                          'staff-status-notice',
                          error && 'staff-status-field-error',
                          action.error && 'staff-status-api-error',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onChange={(e) => {
                          action.clearError();
                          setDraft({ id: jobId, user, value: e.target.value });
                        }}
                      >
                        <option value="">Chọn trạng thái</option>
                        {job.allowedStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                      {error && (
                        <p className="field-error" id="staff-status-field-error">
                          {error}
                        </p>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="button"
                      disabled={action.busy || job.readOnly || !job.allowedStatuses.length}
                      aria-describedby="staff-status-notice"
                    >
                      {action.busy ? 'Đang lưu…' : 'Lưu trạng thái'}
                    </button>
                    {action.busy && <p role="status">Đang lưu trạng thái công việc…</p>}
                    {editor && (
                      <button
                        className="button"
                        type="submit"
                        name="status"
                        value="Hoàn thành"
                        disabled={
                          action.busy || job.readOnly || !job.allowedStatuses.includes('Hoàn thành')
                        }
                        aria-describedby="staff-status-notice"
                      >
                        Đánh dấu đã hoàn thành
                      </button>
                    )}
                  </form>
                  {job.type === 'shoot' && (
                    <Link className="button button-secondary" to={uploadLink(jobId)}>
                      Ảnh xem trước →
                    </Link>
                  )}
                </section>
              </div>
            </>
          )}
        </AsyncView>
      )}
    </StaffFrame>
  );
}
