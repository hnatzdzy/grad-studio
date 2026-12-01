import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import PreviewFrame from '../customer/gallery/PreviewFrame.jsx';
import { usePreviewImages } from '../customer/gallery/usePreviewImages.js';
import { galleryScope } from '../customer/gallery/sessionScope.js';
import './staff.css';

export const JOB_TYPES = { makeup: 'Trang điểm', shoot: 'Chụp ảnh', edit: 'Chỉnh ảnh' };
export const JOB_STATUSES = ['Chưa bắt đầu', 'Đang làm', 'Hoàn thành'];
export const jobLink = (id) => '/staff/cong-viec/' + encodeURIComponent(id);
export const uploadLink = (id) => '/staff/anh-xem-truoc/' + encodeURIComponent(id);
export const dayKey = (iso) => iso?.slice(0, 10) ?? '';
export const dateOf = (day) => new Date(day + 'T12:00:00+07:00');
export const addDays = (day, n) =>
  new Date(dateOf(day).getTime() + n * 86400000).toISOString().slice(0, 10);
export const monday = (day) => addDays(day, -((dateOf(day).getUTCDay() + 6) % 7));
export const formatDay = (iso) =>
  iso
    ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full', timeZone: 'Asia/Ho_Chi_Minh' }).format(
        new Date(iso.length === 10 ? iso + 'T12:00:00+07:00' : iso),
      )
    : 'Không có lịch hẹn';
const clock = (iso) =>
  new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(iso));
export const timeRange = (job) =>
  job.start && job.end ? `${clock(job.start)}–${clock(job.end)}` : 'Không có giờ hẹn';

export function StaffFrame({ title, description, actions, back, children }) {
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => ref.current?.focus({ preventScroll: true }), [pathname]);
  return (
    <div className="staff-ui">
      {back && (
        <Link className="staff-back" to="/staff/viec-cua-toi">
          ← Việc của tôi
        </Link>
      )}
      <div className="staff-heading">
        <div className="staff-heading-copy">
          <h1 ref={ref} tabIndex={-1}>
            {title}
          </h1>
          {description && <p>{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

export function StaffStatus({ children }) {
  const tone = children === 'Hoàn thành' ? 'is-success' : children === 'Đã hủy' ? 'is-danger' : '';
  return <span className={`staff-status ${tone}`}>{children}</span>;
}

export function MissingJob() {
  return (
    <p className="staff-notice">
      Không tìm thấy việc này. Mở Việc của tôi và chọn một việc được giao.
    </p>
  );
}

export function ForeignJobHelp({ error }) {
  if (error?.status !== 403) return null;
  return (
    <div className="staff-notice">
      <p>Việc này không thuộc phân công của bạn. Hãy chọn một việc trong danh sách của mình.</p>
      <Link className="staff-back" to="/staff/viec-cua-toi">
        Mở Việc của tôi →
      </Link>
    </div>
  );
}

export function JobFacts({ job }) {
  return (
    <dl className="staff-facts">
      <div>
        <dt>Booking</dt>
        <dd>{job.bookingCode}</dd>
      </div>
      <div>
        <dt>Loại việc</dt>
        <dd>{JOB_TYPES[job.type] ?? job.type}</dd>
      </div>
      <div>
        <dt>Ngày</dt>
        <dd>{formatDay(job.start)}</dd>
      </div>
      <div>
        <dt>Giờ</dt>
        <dd>{timeRange(job)}</dd>
      </div>
      <div>
        <dt>Phòng</dt>
        <dd>
          {job.rooms.length
            ? job.rooms.map((r) => r.name).join(', ')
            : 'Không có phòng được ghi cho việc này'}
        </dd>
      </div>
      <div>
        <dt>Booking hiện tại</dt>
        <dd>
          <StaffStatus>{job.bookingStatus}</StaffStatus>
        </dd>
      </div>
    </dl>
  );
}

export function JobCard({ job }) {
  return (
    <li className="staff-job">
      <Link className="staff-card staff-job-link" to={jobLink(job.jobId)}>
        <div className="staff-row">
          <p className="staff-time">{timeRange(job)}</p>
          <div className="staff-job-badges">
            <span className="staff-type">{JOB_TYPES[job.type]}</span>
            <StaffStatus>{job.status}</StaffStatus>
          </div>
        </div>
        <h3>
          {JOB_TYPES[job.type]} {job.customerName} ({job.bookingCode})
        </h3>
        {job.rooms.length > 0 && (
          <p className="staff-small">{job.rooms.map((r) => r.name).join(', ')}</p>
        )}
        <p className="staff-small">{job.package}</p>
        {job.bookingStatus === 'Đã hủy' && (
          <p className="staff-notice is-danger">Booking đã hủy. Công việc chỉ để xem lại.</p>
        )}
        <span className="staff-link-text">Mở công việc →</span>
      </Link>
    </li>
  );
}

export function PhotoWorkList({ jobs }) {
  const photos = jobs.filter((job) => job.type === 'shoot' || job.type === 'edit');
  if (!photos.length)
    return <p className="async-empty">Bạn không có việc chụp hoặc chỉnh ảnh được giao.</p>;
  return (
    <ul className="staff-list staff-photo-work">
      {photos.map((job) => (
        <li key={job.jobId}>
          <Link
            className="staff-card staff-photo-work-link"
            to={job.type === 'shoot' ? uploadLink(job.jobId) : jobLink(job.jobId)}
          >
            <span className="staff-photo-work-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                {job.type === 'shoot' ? (
                  <>
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="9" cy="9" r="2" />
                    <path d="m4 19 6-6 4 4 3-3 4 4" />
                  </>
                ) : (
                  <path d="m5 19 2-6L17 3l4 4-10 10-6 2Zm2-6 4 4M14 6l4 4" />
                )}
              </svg>
            </span>
            <span className="staff-photo-work-copy">
              <strong>
                {job.type === 'shoot' ? 'Ảnh xem trước' : 'Chỉnh ảnh'} ({job.bookingCode})
              </strong>
              <span className="staff-small">
                {job.customerName}, {job.bookingStatus === 'Đã hủy' ? 'Booking đã hủy' : job.status}
              </span>
            </span>
            <span aria-hidden="true">›</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PhotoTile({ photo, image, need, retry, index, renderControls }) {
  const [broken, setBroken] = useState(null);
  const failed = image?.status === 'error' || (image?.src && broken === image.src);
  const frame = (
    <PreviewFrame
      preview={photo}
      image={failed ? { status: 'error' } : image}
      onNeed={need}
      onBroken={(_id, src) => setBroken(src)}
    />
  );
  return (
    <li className={'staff-photo' + (renderControls ? ' staff-edit-photo' : '')}>
      {renderControls ? (
        <div className="staff-edit-image">
          {image?.status === 'ready' && !failed ? (
            <a
              href={image.src}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={'Mở ảnh ' + photo.photoId}
            >
              {frame}
            </a>
          ) : (
            frame
          )}
          <p className="staff-edit-photo-id" id={'staff-photo-label-' + photo.photoId}>
            {photo.photoId}
          </p>
        </div>
      ) : (
        <>
          {frame}
          <p className="staff-small" id={'staff-photo-label-' + photo.photoId}>
            {index + 1}. {photo.photoId}
          </p>
        </>
      )}
      {failed ? (
        <button
          className="button button-secondary"
          type="button"
          onClick={() => retry(photo.photoId)}
        >
          Thử lại ảnh {index + 1}
        </button>
      ) : (
        image?.status === 'ready' &&
        !renderControls && (
          <a className="staff-back" href={image.src} target="_blank" rel="noopener noreferrer">
            Mở ảnh {index + 1}
          </a>
        )
      )}
      {renderControls?.(photo, index)}
    </li>
  );
}

export function StaffPhotos({ jobId, photos, emptyMessage, renderControls }) {
  const { user } = useAuth();
  const image = usePreviewImages(galleryScope(user, jobId));
  if (!photos.length) return <p className="async-empty">{emptyMessage}</p>;
  return (
    <ul className="staff-photos">
      {photos.map((p, i) => (
        <PhotoTile
          key={p.photoId}
          photo={p}
          index={i}
          image={image.images[p.photoId]}
          need={image.need}
          retry={image.retry}
          renderControls={renderControls}
        />
      ))}
    </ul>
  );
}
