import { useRef, useState } from 'react';
import { createAdminAccount, listAdminAccounts } from '../../api/superadmin.js';
import { useApi } from '../../api/useApi.js';
import AsyncView from '../../components/AsyncView.jsx';
import Field from '../../components/Field.jsx';
import './superadmin.css';

// S1, step G11. The list and the create form follow docs/api/admin.md: name 1 to 100
// characters, e-mail in the form name@domain.tld up to 254, password 8 to 100.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_NAMES = ['name', 'email', 'password'];
const EMPTY = { name: '', email: '', password: '' };

function validate({ name, email, password }) {
  const fields = {};
  if (!name.trim()) fields.name = 'Nhập tên.';
  else if (name.trim().length > 100) fields.name = 'Tên tối đa 100 ký tự.';
  const mail = email.trim();
  if (!mail) fields.email = 'Nhập e-mail.';
  else if (mail.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL_PATTERN.test(mail)) fields.email = 'E-mail không đúng định dạng.';
  if (!password) fields.password = 'Nhập mật khẩu.';
  else if (password.length < 8 || password.length > 100) {
    fields.password = 'Mật khẩu phải từ 8 đến 100 ký tự.';
  }
  return fields;
}

// The API sends ISO 8601 with +07:00, already in Vietnam time: read it as written.
function formatCreatedAt(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso ?? '');
  return match ? `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}` : '';
}

export default function AdminAccountsPage() {
  const { status, data, error, reload } = useApi(listAdminAccounts);
  const [values, setValues] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const inputs = useRef({});

  function focusFirstError(errors) {
    const first = FIELD_NAMES.find((name) => errors[name]);
    if (first) inputs.current[first]?.focus();
    return Boolean(first);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    if (submitted) setFieldErrors(validate(nextValues));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending) return;
    setSubmitted(true);
    setFormError('');
    setCreated('');
    const errors = validate(values);
    setFieldErrors(errors);
    if (focusFirstError(errors)) return;

    setSending(true);
    try {
      const { account } = await createAdminAccount({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      setValues(EMPTY);
      setSubmitted(false);
      setFieldErrors({});
      setCreated(`Đã tạo tài khoản Admin ${account.name} (${account.email}).`);
      reload();
    } catch (failure) {
      const fields = failure.fields ?? {};
      const mine = Object.fromEntries(
        Object.entries(fields).filter(([name]) => FIELD_NAMES.includes(name)),
      );
      const others = Object.entries(fields)
        .filter(([name]) => !FIELD_NAMES.includes(name))
        .map(([, message]) => message);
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
      <h1>Tài khoản Admin</h1>
      <p>Xem danh sách Admin và tạo tài khoản mới. Tài khoản Admin không sửa hay xóa được.</p>
      <div className="system-columns">
        <section aria-labelledby="accounts-title">
          <h2 id="accounts-title">Danh sách Admin</h2>
          <AsyncView
            status={status}
            error={error}
            onRetry={reload}
            isEmpty={data?.accounts?.length === 0}
            emptyMessage="Chưa có tài khoản Admin nào."
            loadingMessage="Đang tải danh sách Admin…"
          >
            <ul className="account-list">
              {data?.accounts.map((account) => (
                <li key={account.id} className="account-item">
                  <strong>{account.name}</strong>
                  <span>{account.email}</span>
                  <span className="account-meta">Tạo lúc {formatCreatedAt(account.createdAt)}</span>
                </li>
              ))}
            </ul>
          </AsyncView>
        </section>
        <section aria-labelledby="create-title">
          <h2 id="create-title">Tạo Admin mới</h2>
          <div role="status">{created && <p className="form-success">{created}</p>}</div>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <form className="system-form" noValidate onSubmit={handleSubmit}>
            <Field
              id="account-name"
              name="name"
              label="Tên"
              autoComplete="off"
              value={values.name}
              onChange={handleChange}
              error={fieldErrors.name}
              ref={(element) => {
                inputs.current.name = element;
              }}
            />
            <Field
              id="account-email"
              name="email"
              type="email"
              label="E-mail đăng nhập"
              autoComplete="off"
              value={values.email}
              onChange={handleChange}
              error={fieldErrors.email}
              ref={(element) => {
                inputs.current.email = element;
              }}
            />
            <Field
              id="account-password"
              name="password"
              type="password"
              label="Mật khẩu"
              hint="Từ 8 đến 100 ký tự."
              autoComplete="new-password"
              value={values.password}
              onChange={handleChange}
              error={fieldErrors.password}
              ref={(element) => {
                inputs.current.password = element;
              }}
            />
            <button type="submit" className="button" disabled={sending}>
              {sending ? 'Đang tạo…' : 'Tạo tài khoản Admin'}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
