import { useEffect, useRef, useState } from 'react';
import { getSettings, saveSettings } from '../../api/superadmin.js';
import { useApi } from '../../api/useApi.js';
import AsyncView from '../../components/AsyncView.jsx';
import Field from '../../components/Field.jsx';
import './superadmin.css';

// S2, step G11. The fields and limits follow docs/api/admin.md: opening and closing
// time as HH:MM for each day, its open/closed state, and the reminder lead time as a
// whole number of hours from 1 to 168.
const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const DAYS = [
  { key: 'monday', title: 'Thứ Hai' },
  { key: 'tuesday', title: 'Thứ Ba' },
  { key: 'wednesday', title: 'Thứ Tư' },
  { key: 'thursday', title: 'Thứ Năm' },
  { key: 'friday', title: 'Thứ Sáu' },
  { key: 'saturday', title: 'Thứ Bảy' },
  { key: 'sunday', title: 'Chủ nhật' },
];
const FIELD_ORDER = [
  ...DAYS.flatMap(({ key }) => [key + 'Closed', key + 'Open', key + 'Close']),
  'reminderLeadHours',
  'windowStart',
  'windowEnd',
];
const API_FIELDS = Object.fromEntries([
  ...DAYS.flatMap(({ key }) =>
    ['open', 'close', 'closed'].map((field) => [
      'openingHours.' + key + '.' + field,
      key + field[0].toUpperCase() + field.slice(1),
    ]),
  ),
  ['reminderLeadHours', 'reminderLeadHours'],
  ['reminderSendWindow', 'windowStart'],
  ['reminderSendWindow.start', 'windowStart'],
  ['reminderSendWindow.end', 'windowEnd'],
]);
const LEAD_MESSAGE = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';

function toValues({ openingHours, reminderLeadHours, reminderSendWindow }) {
  const values = {
    reminderLeadHours: String(reminderLeadHours),
    windowStart: reminderSendWindow?.start ?? '07:00',
    windowEnd: reminderSendWindow?.end ?? '21:00',
  };
  DAYS.forEach(({ key }, index) => {
    const day = openingHours[key] ?? openingHours[index < 5 ? 'weekday' : 'weekend'];
    values[key + 'Open'] = day.open;
    values[key + 'Close'] = day.close;
    values[key + 'Closed'] = day.closed ?? false;
  });
  return values;
}
function toSettings(values) {
  return {
    openingHours: Object.fromEntries(
      DAYS.map(({ key }) => [
        key,
        {
          open: values[key + 'Open'],
          close: values[key + 'Close'],
          closed: values[key + 'Closed'],
        },
      ]),
    ),
    reminderLeadHours: Number(values.reminderLeadHours),
    reminderSendWindow: { start: values.windowStart, end: values.windowEnd },
  };
}
function validate(values) {
  const fields = {};
  for (const { key } of DAYS) {
    const open = values[key + 'Open'],
      close = values[key + 'Close'];
    if (!TIME_PATTERN.test(open)) fields[key + 'Open'] = 'Giờ không đúng định dạng.';
    if (!TIME_PATTERN.test(close)) fields[key + 'Close'] = 'Giờ không đúng định dạng.';
    else if (TIME_PATTERN.test(open) && close <= open)
      fields[key + 'Close'] = 'Giờ đóng cửa phải sau giờ mở cửa.';
  }
  const hours = Number(values.reminderLeadHours);
  if (!values.reminderLeadHours.trim() || !Number.isInteger(hours) || hours < 1 || hours > 168)
    fields.reminderLeadHours = LEAD_MESSAGE;
  if (!TIME_PATTERN.test(values.windowStart)) fields.windowStart = 'Giờ không đúng định dạng.';
  if (!TIME_PATTERN.test(values.windowEnd)) fields.windowEnd = 'Giờ không đúng định dạng.';
  else if (TIME_PATTERN.test(values.windowStart) && values.windowEnd <= values.windowStart)
    fields.windowEnd = 'Giờ kết thúc phải sau giờ bắt đầu.';
  return fields;
}

function ReminderExample({ values }) {
  if (Object.keys(validate(values)).length)
    return <p className="reminder-example">Điền giờ hợp lệ để xem ví dụ cách tính nhắc.</p>;
  // An illustrative milestone, not a booking record. The API computes the real reminders.
  const nominal =
    Date.parse('2026-10-24T13:00:00+07:00') - Number(values.reminderLeadHours) * 3600000;
  const date = new Date(nominal + 7 * 3600000).toISOString().slice(0, 10);
  const from = Date.parse(`${date}T${values.windowStart}:00+07:00`);
  const to = Date.parse(`${date}T${values.windowEnd}:00+07:00`);
  const at = new Date(nominal < from ? to - 86400000 : nominal > to ? to : nominal);
  const time = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(at);
  const parts = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).formatToParts(at);
  const day = ['day', 'month']
    .map((type) => parts.find((part) => part.type === type).value)
    .join('/');
  return (
    <p className="reminder-example">
      Ví dụ mốc 13:00 ngày 24/10/2026: nhắc gửi lúc {time} ngày {day}.
    </p>
  );
}

function SettingsIcon({ bell = false }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {bell ? (
        <>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4M3 4l-1 4M21 4l1 4" />
        </>
      ) : (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M7 3v4M17 3v4M3 11h18" />
          <circle cx="15" cy="16" r="3" />
          <path d="M15 14v2h2" />
        </>
      )}
    </svg>
  );
}

function SettingsForm({ settings }) {
  const [saved, setSaved] = useState(() => toValues(settings));
  const [values, setValues] = useState(saved);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [formErrorFocus, setFormErrorFocus] = useState(0);
  const inputs = useRef({});
  const messageRef = useRef(null);
  const formErrorRef = useRef(null);
  const barRef = useRef(null);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  // After a save the Lưu button is gone: move focus to the confirmation.
  useEffect(() => {
    if (message) messageRef.current?.focus();
  }, [message]);

  // The save bar is fixed to the bottom of the window: give the page the room it takes,
  // measured, so it follows the bar when the text wraps or the page is zoomed.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return undefined;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--save-bar-height', `${bar.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--save-bar-height');
    };
  }, [dirty]);

  // A message that belongs to no field is read at the top of the form, but the person
  // pressed Lưu at the bottom: bring it into view.
  useEffect(() => {
    if (formErrorFocus > 0) formErrorRef.current?.focus();
  }, [formErrorFocus]);

  function focusFirstError(errors) {
    const first = FIELD_ORDER.find((name) => errors[name]);
    if (first) inputs.current[first]?.focus();
    return Boolean(first);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    setMessage('');
    if (submitted) setFieldErrors(validate(nextValues));
  }

  function toggleDay(key, open) {
    const next = { ...values, [key + 'Closed']: !open };
    if (
      !open &&
      (!TIME_PATTERN.test(next[key + 'Open']) ||
        !TIME_PATTERN.test(next[key + 'Close']) ||
        next[key + 'Close'] <= next[key + 'Open'])
    ) {
      next[key + 'Open'] = saved[key + 'Open'];
      next[key + 'Close'] = saved[key + 'Close'];
    }
    setValues(next);
    setMessage('');
    if (submitted) setFieldErrors(validate(next));
  }

  function handleCancel() {
    setValues(saved);
    setFieldErrors({});
    setFormError('');
    setSubmitted(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending) return;
    setSubmitted(true);
    setFormError('');
    setMessage('');
    const errors = validate(values);
    setFieldErrors(errors);
    if (focusFirstError(errors)) return;

    setSending(true);
    try {
      const { settings: stored } = await saveSettings(toSettings(values));
      // Show what the server stored, not what was typed.
      const storedValues = toValues(stored);
      setSaved(storedValues);
      setValues(storedValues);
      setSubmitted(false);
      setFieldErrors({});
      setMessage('Đã lưu. Áp dụng cho booking và nhắc lịch mới.');
    } catch (failure) {
      const mine = {};
      const others = [];
      for (const [name, text] of Object.entries(failure.fields ?? {})) {
        if (API_FIELDS[name]) mine[API_FIELDS[name]] = text;
        else others.push(text);
      }
      setFieldErrors(mine);
      // A message not tied to one field stays visible at the top of the form.
      setFormError(
        Object.keys(mine).length > 0 ? others.join(' ') : [failure.message, ...others].join(' '),
      );
      if (!focusFirstError(mine)) setFormErrorFocus((count) => count + 1);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <div role="status">
        {message && (
          <p ref={messageRef} tabIndex={-1} className="form-success">
            {message}
          </p>
        )}
      </div>
      {formError && (
        <p ref={formErrorRef} tabIndex={-1} className="form-error" role="alert">
          {formError}
        </p>
      )}
      <form id="settings-form" noValidate onSubmit={handleSubmit}>
        <div className="settings-grid">
          <section className="settings-card" aria-labelledby="hours-title">
            <h2 id="hours-title" className="card-label">
              <SettingsIcon />
              Giờ mở cửa
            </h2>
            {DAYS.map(({ key, title }) => (
              <fieldset key={key} className="hours-item">
                <legend className="hours-day-header">
                  <span>{title}</span>
                  <label className="hours-toggle" htmlFor={'settings-' + key + '-open-day'}>
                    <input
                      id={'settings-' + key + '-open-day'}
                      type="checkbox"
                      role="switch"
                      checked={!values[key + 'Closed']}
                      aria-invalid={fieldErrors[key + 'Closed'] ? true : undefined}
                      aria-describedby={
                        fieldErrors[key + 'Closed']
                          ? 'settings-' + key + '-closed-error'
                          : undefined
                      }
                      disabled={sending}
                      onChange={(event) => toggleDay(key, event.target.checked)}
                      ref={(element) => {
                        inputs.current[key + 'Closed'] = element;
                      }}
                    />
                    <span className="hours-switch" aria-hidden="true" />
                    <span>{values[key + 'Closed'] ? 'Đóng cửa' : 'Mở'}</span>
                  </label>
                </legend>
                {fieldErrors[key + 'Closed'] && (
                  <p className="field-error" id={'settings-' + key + '-closed-error'}>
                    {fieldErrors[key + 'Closed']}
                  </p>
                )}
                <div className="hours-row">
                  <Field
                    id={`settings-${key}-open`}
                    name={`${key}Open`}
                    type="time"
                    label="Giờ mở cửa"
                    disabled={values[key + 'Closed']}
                    value={values[`${key}Open`]}
                    onChange={handleChange}
                    error={fieldErrors[`${key}Open`]}
                    ref={(element) => {
                      inputs.current[`${key}Open`] = element;
                    }}
                  />
                  <Field
                    id={`settings-${key}-close`}
                    name={`${key}Close`}
                    type="time"
                    label="Giờ đóng cửa"
                    disabled={values[key + 'Closed']}
                    value={values[`${key}Close`]}
                    onChange={handleChange}
                    error={fieldErrors[`${key}Close`]}
                    ref={(element) => {
                      inputs.current[`${key}Close`] = element;
                    }}
                  />
                </div>
              </fieldset>
            ))}
            <p className="card-note">
              Admin chỉ đề xuất giờ, tạo booking và đổi giờ trong khung này. Booking đã có giữ
              nguyên.
            </p>
          </section>
          <section className="settings-card" aria-labelledby="reminder-title">
            <h2 id="reminder-title" className="card-label">
              <SettingsIcon bell />
              Thời điểm gửi nhắc
            </h2>
            <div className="field">
              <label htmlFor="settings-lead-hours">Nhắc trước mốc sớm nhất của buổi</label>
              <select
                id="settings-lead-hours"
                name="reminderLeadHours"
                value={values.reminderLeadHours}
                onChange={handleChange}
                aria-invalid={fieldErrors.reminderLeadHours ? 'true' : undefined}
                aria-describedby={fieldErrors.reminderLeadHours ? 'settings-lead-error' : undefined}
                ref={(element) => {
                  inputs.current.reminderLeadHours = element;
                }}
              >
                {Array.from({ length: 168 }, (_, i) => i + 1).map((hours) => (
                  <option key={hours} value={hours}>
                    {hours} giờ
                  </option>
                ))}
              </select>
              {fieldErrors.reminderLeadHours && (
                <p id="settings-lead-error" className="field-error">
                  {fieldErrors.reminderLeadHours}
                </p>
              )}
            </div>
            <fieldset className="reminder-window">
              <legend>Chỉ gửi trong khung giờ</legend>
              <div className="hours-row">
                <Field
                  id="settings-window-start"
                  name="windowStart"
                  type="time"
                  label="Giờ bắt đầu"
                  value={values.windowStart}
                  onChange={handleChange}
                  error={fieldErrors.windowStart}
                  ref={(element) => {
                    inputs.current.windowStart = element;
                  }}
                />
                <Field
                  id="settings-window-end"
                  name="windowEnd"
                  type="time"
                  label="Giờ kết thúc"
                  value={values.windowEnd}
                  onChange={handleChange}
                  error={fieldErrors.windowEnd}
                  ref={(element) => {
                    inputs.current.windowEnd = element;
                  }}
                />
              </div>
            </fieldset>
            <p className="card-note">
              Ngoài khung: trước giờ bắt đầu thì gửi cuối khung hôm trước; sau giờ kết thúc thì gửi
              cuối khung cùng ngày.
            </p>
            <fieldset className="reminder-channels">
              <legend>Kênh gửi</legend>
              <label>
                <input type="checkbox" checked disabled /> Email
              </label>
              <label>
                <input type="checkbox" checked disabled /> Trong tài khoản
              </label>
              <p className="card-note">
                Luôn gửi qua cả hai kênh. Thay đổi chỉ áp dụng cho nhắc được tạo sau khi lưu.
              </p>
            </fieldset>
            <ReminderExample values={values} />
          </section>
        </div>
      </form>
      {dirty && (
        <div ref={barRef} role="region" aria-label="Lưu cài đặt" className="save-bar">
          <div className="container save-bar-inner">
            <p role="status" className="save-bar-text">
              Có thay đổi chưa lưu
            </p>
            <div className="save-bar-actions">
              <button
                type="button"
                className="button button-secondary"
                disabled={sending}
                onClick={handleCancel}
              >
                Hủy
              </button>
              <button type="submit" form="settings-form" className="button" disabled={sending}>
                {sending ? 'Đang lưu…' : 'Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { status, data, error, reload } = useApi(getSettings);
  return (
    <div className="superadmin-page">
      <div className="page-head">
        <div>
          <h1>Cài đặt</h1>
          <p>Cấu hình chung của studio. Thay đổi chỉ áp dụng cho booking và nhắc lịch mới.</p>
        </div>
      </div>
      <AsyncView
        status={status}
        error={error}
        onRetry={reload}
        isEmpty={!data?.settings}
        emptyMessage="Chưa có cài đặt nào."
        loadingMessage="Đang tải cài đặt…"
      >
        <SettingsForm settings={data?.settings} />
      </AsyncView>
    </div>
  );
}
