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
];
const API_FIELDS = Object.fromEntries([
  ...DAYS.flatMap(({ key }) =>
    ['open', 'close', 'closed'].map((field) => [
      'openingHours.' + key + '.' + field,
      key + field[0].toUpperCase() + field.slice(1),
    ]),
  ),
  ['reminderLeadHours', 'reminderLeadHours'],
]);
const LEAD_MESSAGE = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';

function toValues({ openingHours, reminderLeadHours }) {
  const values = { reminderLeadHours: String(reminderLeadHours) };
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
  return fields;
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
                      disabled={sending}
                      onChange={(event) => toggleDay(key, event.target.checked)}
                      ref={(element) => {
                        inputs.current[key + 'Closed'] = element;
                      }}
                    />
                    <span>{values[key + 'Closed'] ? 'Đóng cửa' : 'Mở'}</span>
                  </label>
                </legend>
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
              Thời điểm gửi nhắc
            </h2>
            <Field
              id="settings-lead-hours"
              name="reminderLeadHours"
              type="number"
              inputMode="numeric"
              min="1"
              max="168"
              step="1"
              label="Nhắc trước mốc sớm nhất của buổi (giờ)"
              hint="Từ 1 đến 168 giờ. Chỉ áp dụng cho các nhắc được tạo sau khi lưu."
              value={values.reminderLeadHours}
              onChange={handleChange}
              error={fieldErrors.reminderLeadHours}
              ref={(element) => {
                inputs.current.reminderLeadHours = element;
              }}
            />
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
    <>
      <h1>Cài đặt</h1>
      <p>Cấu hình chung của studio. Thay đổi chỉ áp dụng cho booking và nhắc lịch mới.</p>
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
    </>
  );
}
