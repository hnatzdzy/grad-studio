import { listStaffJobs } from '../../api/staffJobs.js';
import { Link } from 'react-router';
import AsyncView from '../../components/AsyncView.jsx';
import { useStaffData, useStaffJob } from '../../components/staff/useStaffData.js';
import {
  PhotoWorkList,
  StaffFrame,
  StaffPhotos,
  uploadLink,
} from '../../components/staff/StaffParts.jsx';

function BookingPhotos({ assignment }) {
  const state = useStaffJob(assignment.jobId);
  const photos = state.data?.job?.previews?.photos ?? [];
  return (
    <section className="staff-card staff-stack staff-upload-gallery">
      <div className="staff-row">
        <div>
          <h2>{assignment.bookingCode}</h2>
          <p className="staff-small">{assignment.customerName}</p>
        </div>
        <Link className="staff-back" to={uploadLink(assignment.jobId)}>
          Mở ảnh booking →
        </Link>
      </div>
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải ảnh booking…"
        isEmpty={state.status === 'ready' && !photos.length}
        emptyMessage="Booking chưa có ảnh xem trước."
      >
        <StaffPhotos
          jobId={assignment.jobId}
          photos={photos.slice(0, 6)}
          emptyMessage="Booking chưa có ảnh xem trước."
        />
        {photos.length > 6 && (
          <Link className="staff-back" to={uploadLink(assignment.jobId)}>
            Xem đủ {photos.length} ảnh →
          </Link>
        )}
      </AsyncView>
    </section>
  );
}

export default function PhotoWorkPage() {
  const state = useStaffData(listStaffJobs);
  const jobs = state.data?.jobs ?? [];
  return (
    <StaffFrame
      title="Ảnh"
      description="Mở việc chụp để xem và đăng ảnh xem trước, hoặc mở việc chỉnh ảnh được giao."
    >
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải việc ảnh…"
        isEmpty={!jobs.some((job) => job.type === 'shoot' || job.type === 'edit')}
        emptyMessage="Bạn không có việc chụp hoặc chỉnh ảnh được giao."
      >
        <div className="staff-stack">
          {jobs
            .filter((job) => job.type === 'shoot')
            .map((job) => (
              <BookingPhotos key={job.jobId} assignment={job} />
            ))}
          {jobs.some((job) => job.type === 'edit') && (
            <PhotoWorkList jobs={jobs.filter((job) => job.type === 'edit')} />
          )}
        </div>
      </AsyncView>
    </StaffFrame>
  );
}
