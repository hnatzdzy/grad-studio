// PO 32: package inclusion and selected extras are distinct from the extras menu.
import { data } from './schedule.mjs';

export function makeupRequirement(pkg, extras) {
  const selected = Array.isArray(extras) && extras.includes('Trang điểm');
  if (typeof pkg.includesMakeup === 'boolean') return pkg.includesMakeup || selected;
  // An explicit selection is sufficient evidence even for a legacy package fixture.
  if (pkg.includesMakeup === undefined && selected) return true;
  return null;
}

export function makeupScheduleError(items, required) {
  const staff = items.flatMap((item) =>
    item.resources.map((resource) => data.studio.staff.find((s) => s.resource === resource)),
  );
  if (required && !staff.some((s) => s?.jobs.includes('makeup')))
    return 'Thêm mốc trang điểm và nhân sự phù hợp.';
  if (!required && staff.some((s) => s?.jobs.includes('makeup') && !s.jobs.includes('shoot')))
    return 'Booking này không có trang điểm, không thêm nhân sự trang điểm.';
  return null;
}
