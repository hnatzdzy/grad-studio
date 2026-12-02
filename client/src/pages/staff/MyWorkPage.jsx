import { useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { listStaffJobs } from '../../api/staffJobs.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useStaffData } from '../../components/staff/useStaffData.js';
import { initialWorkDay } from '../../components/staff/staffSchedule.js';
import {
  addDays,
  dateOf,
  dayKey,
  formatDay,
  JobCard,
  monday,
  PhotoWorkList,
  StaffFrame,
} from '../../components/staff/StaffParts.jsx';

function WorkSchedule({ jobs, selected, setSelected, view }) {
  const start = monday(selected);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const visibleDays = view === 'day' ? [selected] : days;
  return (
    <div className="staff-columns">
      <section className="staff-stack" aria-label="Lịch công việc">
        <div className="staff-days" role="group" aria-label="Chọn ngày xem việc">
          {days.map((day) => {
            const count = jobs.filter((job) => dayKey(job.start) === day).length;
            return (
              <button
                type="button"
                key={day}
                aria-pressed={day === selected}
                onClick={() => setSelected(day)}
                aria-label={formatDay(day) + ', ' + count + ' việc'}
              >
                <span>
                  {new Intl.DateTimeFormat('vi-VN', {
                    weekday: 'narrow',
                    timeZone: 'Asia/Ho_Chi_Minh',
                  }).format(dateOf(day))}
                </span>
                <strong>{dateOf(day).getUTCDate()}</strong>
                <span className={'staff-day-dot' + (count ? ' has-work' : '')} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {visibleDays.map((day) => {
          const shown = jobs.filter((job) => job.start && dayKey(job.start) === day);
          return (
            <section className="staff-stack" key={day} aria-label={formatDay(day)}>
              <h2 className="staff-label">{formatDay(day)}</h2>
              {shown.length ? (
                <ul className="staff-timeline">
                  {shown.map((job) => (
                    <JobCard job={job} key={job.jobId} />
                  ))}
                </ul>
              ) : (
                <p className="staff-notice">
                  Ngày này bạn không có lịch hẹn nào. Việc chỉnh ảnh không có giờ hẹn nằm trong mục
                  Việc ảnh.
                </p>
              )}
            </section>
          );
        })}
      </section>
      <aside className="staff-stack" aria-labelledby="staff-photo-tasks-title">
        <h2 id="staff-photo-tasks-title" className="staff-label">
          Việc ảnh
        </h2>
        <PhotoWorkList jobs={jobs} />
      </aside>
    </div>
  );
}

export default function MyWorkPage() {
  const { user } = useAuth();
  const state = useStaffData(listStaffJobs);
  const jobs = state.data?.jobs ?? [];
  const [choice, setChoice] = useState(null);
  const current = choice?.user === user ? choice : null;
  const selected = current?.day ?? initialWorkDay(jobs);
  const view = current?.view ?? 'day';
  const setSelected = (day) => setChoice({ user, day, view });
  const start = monday(selected);
  const shoots = jobs.filter(
    (job) =>
      job.type === 'shoot' &&
      job.start &&
      (view === 'day'
        ? dayKey(job.start) === selected
        : dayKey(job.start) >= start && dayKey(job.start) <= addDays(start, 6)),
  ).length;
  const photos = jobs.filter((job) => job.type === 'shoot' || job.type === 'edit').length;
  const period =
    view === 'day'
      ? 'Ngày ' +
        new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(dateOf(selected))
      : 'Tuần đang xem';
  return (
    <StaffFrame
      title={'Chào ' + user.name.trim().split(/\s+/).at(-1)}
      description={
        state.status === 'ready'
          ? period + ': ' + shoots + ' buổi chụp và ' + photos + ' việc ảnh được giao.'
          : 'Lịch và công việc Admin đã giao cho bạn.'
      }
      actions={
        state.status === 'ready' &&
        jobs.length > 0 && (
          <div className="staff-view-controls">
            <div className="staff-week-nav" role="group" aria-label="Chuyển tuần">
              <button
                type="button"
                aria-label="Tuần trước"
                onClick={() => setSelected(addDays(selected, -7))}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Tuần sau"
                onClick={() => setSelected(addDays(selected, 7))}
              >
                ›
              </button>
            </div>
            <div className="staff-switch" role="group" aria-label="Cách xem lịch">
              <button
                type="button"
                aria-pressed={view === 'day'}
                onClick={() => setChoice({ user, day: selected, view: 'day' })}
              >
                Ngày
              </button>
              <button
                type="button"
                aria-pressed={view === 'week'}
                onClick={() => setChoice({ user, day: selected, view: 'week' })}
              >
                Tuần
              </button>
            </div>
          </div>
        )
      }
    >
      <AsyncView
        {...state}
        onRetry={state.reload}
        loadingMessage="Đang tải việc của bạn…"
        isEmpty={!jobs.length}
        emptyMessage="Bạn chưa có việc nào được giao. Việc mới từ Admin sẽ hiện tại đây."
      >
        {jobs.length > 0 && (
          <WorkSchedule jobs={jobs} selected={selected} setSelected={setSelected} view={view} />
        )}
      </AsyncView>
    </StaffFrame>
  );
}
