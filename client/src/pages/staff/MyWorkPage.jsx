import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { listStaffJobs } from '../../api/staffJobs.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useStaffData } from '../../components/staff/useStaffData.js';
import {
  addDays,
  dateOf,
  dayKey,
  formatDay,
  JobCard,
  JOB_TYPES,
  jobLink,
  monday,
  StaffFrame,
  uploadLink,
} from '../../components/staff/StaffParts.jsx';

function WorkSchedule({ jobs }) {
  const first =
    dayKey(jobs.find((j) => j.start)?.start) ||
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  const [selected, setSelected] = useState(first);
  const [view, setView] = useState('day');
  const start = monday(selected);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const shown = jobs.filter(
    (j) =>
      j.start && (view === 'day' ? dayKey(j.start) === selected : days.includes(dayKey(j.start))),
  );
  const photoJobs = jobs.filter((j) => j.type !== 'makeup');
  return (
    <>
      <div className="staff-row">
        <div className="staff-switch" role="group" aria-label="Cách xem lịch">
          <button type="button" aria-pressed={view === 'day'} onClick={() => setView('day')}>
            Ngày
          </button>
          <button type="button" aria-pressed={view === 'week'} onClick={() => setView('week')}>
            Tuần
          </button>
        </div>
        <p className="staff-small">{jobs.length} việc được giao</p>
      </div>
      <div className="staff-columns">
        <section className="staff-stack" aria-labelledby="staff-schedule-title">
          <div className="staff-row staff-calendar-nav">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setSelected(addDays(selected, -7))}
            >
              ← Tuần trước
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setSelected(addDays(selected, 7))}
            >
              Tuần sau →
            </button>
          </div>
          <div className="staff-days" role="group" aria-label="Chọn ngày xem việc">
            {days.map((d) => (
              <button
                type="button"
                key={d}
                aria-pressed={d === selected}
                onClick={() => setSelected(d)}
                aria-label={formatDay(d)}
              >
                <span>
                  {new Intl.DateTimeFormat('vi-VN', {
                    weekday: 'narrow',
                    timeZone: 'Asia/Ho_Chi_Minh',
                  }).format(dateOf(d))}
                </span>
                <strong>{dateOf(d).getUTCDate()}</strong>
                <span className="staff-small">
                  {jobs.filter((j) => dayKey(j.start) === d).length} việc
                </span>
              </button>
            ))}
          </div>
          <h2 id="staff-schedule-title" className="staff-label">
            {view === 'day'
              ? formatDay(selected)
              : `Từ ${formatDay(start)} đến ${formatDay(addDays(start, 6))}`}
          </h2>
          {!shown.length ? (
            <p className="staff-notice">
              {view === 'day'
                ? 'Ngày này bạn không có lịch hẹn nào.'
                : 'Tuần này bạn không có lịch hẹn nào.'}{' '}
              Việc chỉnh ảnh không có giờ hẹn nằm trong mục Việc ảnh.
            </p>
          ) : (
            <ul className="staff-timeline">
              {shown.map((j) => (
                <JobCard job={j} key={j.jobId} />
              ))}
            </ul>
          )}
        </section>
        <aside className="staff-stack" aria-labelledby="staff-photo-tasks-title">
          <h2 id="staff-photo-tasks-title" className="staff-label">
            Việc ảnh
          </h2>
          {!photoJobs.length ? (
            <p className="async-empty">Bạn không có việc chụp hoặc chỉnh ảnh được giao.</p>
          ) : (
            <ul className="staff-stack staff-list">
              {photoJobs.map((j) => (
                <li className="staff-card" key={j.jobId}>
                  <h3>
                    {JOB_TYPES[j.type]} {j.bookingCode}
                  </h3>
                  <p className="staff-small">{j.customerName}</p>
                  <p>{j.status}</p>
                  <Link
                    className="staff-back"
                    to={j.type === 'shoot' ? uploadLink(j.jobId) : jobLink(j.jobId)}
                  >
                    {j.type === 'shoot' ? 'Ảnh xem trước' : 'Mở việc chỉnh ảnh'} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}

export default function MyWorkPage() {
  const { user } = useAuth();
  const state = useStaffData(listStaffJobs);
  const jobs = state.data?.jobs ?? [];
  return (
    <StaffFrame
      title="Việc của tôi"
      description={`Chào ${user.name}. Lịch và công việc Admin đã giao cho bạn.`}
    >
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải việc của bạn…"
        isEmpty={!jobs.length}
        emptyMessage="Bạn chưa có việc nào được giao. Việc mới từ Admin sẽ hiện tại đây."
      >
        {jobs.length > 0 && <WorkSchedule key={user.id} jobs={jobs} />}
      </AsyncView>
    </StaffFrame>
  );
}
