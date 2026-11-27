import { useRef, useState } from 'react';
import { getSettings, saveSettings } from '../../api/superadmin.js';
import { useApi } from '../../api/useApi.js';
import AsyncView from '../../components/AsyncView.jsx';
import Field from '../../components/Field.jsx';
import './superadmin.css';

// S2, step G11. The fields and limits follow docs/api/admin.md: opening and closing
// time as HH:MM for weekdays and for the weekend, and the reminder lead time as a
// whole number of hours from 1 to 168.
const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const DAYS = [
  { key: 'weekday', title: 'Ngày thường', note: 'Thứ Hai đến Thứ Sáu' },
  { key: 'weekend', title: 'Cuối tuần', note: 'Thứ Bảy và Chủ nhật' },
];
const FIELD_ORDER = [
  'weekdayOpen',
  'weekdayClose',
  'weekendOpen',
  'weekendClose',
  'reminderLeadHours',
];
// Where the API names each field, in `details.fields`.
const API_FIELDS = {
  'openingHours.weekday.open': 'weekdayOpen',
  'openingHours.weekday.close': 'weekdayClose',
  'openingHours.weekend.open': 'weekendOpen',
  'openingHours.weekend.close': 'weekendClose',
  reminderLeadHours: 'reminderLeadHours',
};
const LEAD_MESSAGE = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 168.';

function toValues({ openingHours, reminderLeadHours }) {
  return {
    weekdayOpen: openingHours.weekday.open,
    weekdayClose: openingHours.weekday.close,
    weekendOpen: openingHours.weekend.open,
    weekendClose: openingHours.weekend.close,
    reminderLeadHours: String(reminderLeadHours),
  };
}

function toSettings(values) {
  return {
    openingHours: {
      weekday: { open: values.weekdayOpen, close: values.weekdayClose },
      weekend: { open: values.weekendOpen, close: values.weekendClose },
    },
    reminderLeadHours: Number(values.reminderLeadHours),
  };
}

function validate(values) {
  const fields = {};
  for (const { key } of DAYS) {
    const open = values[`${key}Open`];
    const close = values[`${key}Close`];
    if (!TIME_PATTERN.test(open)) fields[`${key}Open`] = 'Giờ không đúng định dạng.';
    if (!TIME_PATTERN.test(close)) fields[`${key}Close`] = 'Giờ không đúng định dạng.';
    else if (TIME_PATTERN.test(open) && close <= open) {
      fields[`${key}Close`] = 'Giờ đóng cửa phải sau giờ mở cửa.';
    }
  }
  const hours = Number(values.reminderLeadHours);
  if (!values.reminderLeadHours.trim() || !Number.isInteger(hours) || hours < 1 || hours > 168) {
    fields.reminderLeadHours = LEAD_MESSAGE;
  }
  return fields;
}

function SettingsForm({ settings }) {
  const [values, setValues] = useState(() => toValues(settings));
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const inputs = useRef({});

  function focusFirstError(errors) {
    const first = FIELD_ORDER.find((name) => errors[name]);
    if (first) inputs.current[first]?.focus();
    return Boolean(first);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    setSaved('');
    if (submitted) setFieldErrors(validate(nextValues));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending) return;
    setSubmitted(true);
    setFormError('');
    setSaved('');
    const errors = validate(values);
    setFieldErrors(errors);
    if (focusFirstError(errors)) return;

    setSending(true);
    try {
      const { settings: stored } = await saveSettings(toSettings(values));
      // Show what the server stored, not what was typed.
      setValues(toValues(stored));
      setSubmitted(false);
      setFieldErrors({});
      setSaved('Đã lưu cài đặt.');
    } catch (failure) {
      const mine = {};
      const others = [];
      for (const [name, message] of Object.entries(failure.fields ?? {})) {
        if (API_FIELDS[name]) mine[API_FIELDS[name]] = message;
        else others.push(message);
      }
      setFieldErrors(mine);
      // A message not tied to one field stays visible at the top of the form.
      setFormError(
        Object.keys(mine).length > 0 ? others.join(' ') : [failure.message, ...others].join(' '),
      );
      focusFirstError(mine);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div role="status">{saved && <p className="form-success">{saved}</p>}</div>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <form className="system-form" noValidate onSubmit={handleSubmit}>
        {DAYS.map(({ key, title, note }) => (
          <fieldset key={key} className="hours-group">
            <legend>
              {title} ({note})
            </legend>
            <div className="hours-row">
              <Field
                id={`settings-${key}-open`}
                name={`${key}Open`}
                type="time"
                label="Giờ mở cửa"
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
        <Field
          id="settings-lead-hours"
          name="reminderLeadHours"
          type="number"
          inputMode="numeric"
          min="1"
          max="168"
          step="1"
          label="Nhắc lịch trước (giờ)"
          hint="Từ 1 đến 168 giờ. Chỉ áp dụng cho các nhắc được tạo sau khi lưu."
          value={values.reminderLeadHours}
          onChange={handleChange}
          error={fieldErrors.reminderLeadHours}
          ref={(element) => {
            inputs.current.reminderLeadHours = element;
          }}
        />
        <button type="submit" className="button" disabled={sending}>
          {sending ? 'Đang lưu…' : 'Lưu cài đặt'}
        </button>
      </form>
    </>
  );
}

export default function SettingsPage() {
  const { status, data, error, reload } = useApi(getSettings);
  return (
    <>
      <h1>Cài đặt hệ thống</h1>
      <p>
        Giờ mở cửa dùng khi Admin đề xuất giờ, tạo booking và đổi giờ. Đổi giờ mở cửa không làm thay
        đổi các booking đã có.
      </p>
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
