import {
  apiError,
  checkFields,
  data,
  findClashes,
  instantOf,
  isObject,
  UNKNOWN_FIELD,
  validationFailed,
  vnParts,
} from './schedule.mjs';

export const invalidStatus = (message) => apiError(409, 'INVALID_STATUS', message);
export const missing = (name) => apiError(404, 'NOT_FOUND', 'Không tìm thấy ' + name + '.');
export const validId = (id) => typeof id === 'string' && id.trim().length > 0 && id.length <= 100;

export function adminRoute(method, path, keys, handle) {
  return {
    method,
    path: '/api/admin/' + path,
    roles: ['admin'],
    handler({ user, params, url, body }) {
      const fields = Object.create(null);
      for (const key of url.searchParams.keys()) if (key !== 'mode') fields[key] = UNKNOWN_FIELD;
      if (keys === null) {
        if (body !== undefined) fields.body = 'Không gửi nội dung cho thao tác này.';
      } else if (!isObject(body)) {
        fields.body = 'Gửi một đối tượng JSON.';
      } else {
        for (const key of Object.keys(body)) {
          if (!keys.includes(key)) fields[key] = UNKNOWN_FIELD;
        }
      }
      if (Object.keys(fields).length) return validationFailed(fields);
      let booking, conversation;
      if (params.code !== undefined) {
        if (!/^GS-[0-9]{4,}$/.test(params.code))
          return validationFailed({ code: 'Mã booking không đúng định dạng.' });
        booking = data.bookings.bookings.find((b) => b.code === params.code);
        if (!booking) return missing('booking này');
      }
      if (params.conversationId !== undefined) {
        let id;
        try {
          id = decodeURIComponent(params.conversationId);
        } catch {
          id = '';
        }
        if (!validId(id)) return validationFailed({ conversationId: 'Mã hội thoại không hợp lệ.' });
        conversation = data.conversations.find((c) => c.conversationId === id);
        if (!conversation) return missing('hội thoại này');
      }
      return handle({ user, body, booking, conversation });
    },
  };
}

// Proposal items carry labels. A schedule change gets its labels from the booking.
export function itemErrors(items, withLabels) {
  const intervals =
    withLabels && Array.isArray(items)
      ? items.map((item) => {
          if (!isObject(item)) return item;
          const { label: _label, ...interval } = item;
          return interval;
        })
      : items;
  const fields = checkFields({ items: intervals });
  if (Array.isArray(items))
    items.forEach((item, n) => {
      if (
        withLabels &&
        (typeof item?.label !== 'string' || !item.label.trim() || item.label.trim().length > 100)
      ) {
        fields[`items[${n}].label`] = 'Nhập tên mốc lịch từ 1 đến 100 ký tự.';
      }
      if (n && instantOf(item?.start) < instantOf(items[n - 1]?.start))
        fields[`items[${n}].start`] = 'Các mốc phải theo thứ tự thời gian.';
    });
  return fields;
}

export function checkSchedule(items, excludeCode) {
  const intervals = items.map(({ resources, start, end }) => ({
    resources,
    start: instantOf(start),
    end: instantOf(end),
  }));
  for (const { resources, start, end } of intervals) {
    for (const resource of resources) {
      if (!Object.hasOwn(data.busy.resources, resource)) return missing('người hoặc phòng này');
    }
    const from = vnParts(start),
      to = vnParts(end);
    const weekday = new Date(from.iso.slice(0, 10) + 'T00:00:00Z').getUTCDay();
    const { open, close } =
      data.settings.openingHours[weekday === 0 || weekday === 6 ? 'weekend' : 'weekday'];
    const day = from.iso.slice(0, 10);
    if (
      start < Date.parse(day + 'T' + open + ':00+07:00') ||
      end > Date.parse(day + 'T' + close + ':00+07:00')
    ) {
      return invalidStatus(
        `Lịch ${from.time}–${to.time} ngày ${from.date} nằm ngoài giờ mở cửa ${open}–${close}.`,
      );
    }
  }
  const [clash] = findClashes(intervals, excludeCode);
  if (!clash) return null;
  const { resource, busyFrom, busyTo, message } = clash;
  return apiError(409, 'SLOT_CLASH', message, { resource, busyFrom, busyTo });
}
