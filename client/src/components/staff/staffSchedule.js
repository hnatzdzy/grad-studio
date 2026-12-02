// Pick a useful initial date without changing the API's order or filtering its jobs.
// Historical demo work remains reachable when there is no upcoming appointment.
export function initialWorkDay(jobs, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const dated = jobs.filter((job) => job.start).sort((a, b) => a.start.localeCompare(b.start));
  const unfinished = dated.filter(
    (job) => !['Đã hủy', 'Hoàn thành'].includes(job.bookingStatus) && job.status !== 'Hoàn thành',
  );
  const notCancelled = dated.filter((job) => job.bookingStatus !== 'Đã hủy');
  const candidates = unfinished.length ? unfinished : notCancelled.length ? notCancelled : dated;
  const next = candidates.find((job) => job.start.slice(0, 10) >= today);
  return (next ?? candidates.at(-1))?.start.slice(0, 10) ?? today;
}
