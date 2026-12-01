import { useEffect, useRef, useState } from 'react';
import { createAdminAccount, listAdminAccounts } from '../../api/superadmin.js';
import { useApi } from '../../api/useApi.js';
import AsyncView from '../../components/AsyncView.jsx';
import Avatar from '../../components/Avatar.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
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
function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

function Identity({ account }) {
  return (
    <div className="identity">
      <Avatar name={account.name} />
      <div>
        <p className="identity-name">{account.name}</p>
        <p className="identity-email">{account.email}</p>
      </div>
    </div>
  );
}

// A table from 768 px, a list of cards below it.
function AccountList({ accounts }) {
  return (
    <>
      <div className="account-table-wrap">
        <table className="account-table">
          <caption className="visually-hidden">Danh sách tài khoản Admin</caption>
          <thead>
            <tr>
              <th scope="col">Họ tên và e-mail</th>
              <th scope="col">Ngày tạo</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id}>
                <td>
                  <Identity account={account} />
                </td>
                <td>{formatDate(account.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="account-cards" aria-label="Danh sách tài khoản Admin">
        {accounts.map((account) => (
          <li key={account.id} className="account-card">
            <Identity account={account} />
            <dl>
              <div>
                <dt>Ngày tạo</dt>
                <dd>{formatDate(account.createdAt)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function CreateAdminDialog({ returnFocus, onClose, onCreated }) {
  const [values, setValues] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const inputs = useRef({});

  // The dialog opens with the cursor in the first field.
  useEffect(() => {
    inputs.current.name?.focus();
  }, []);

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
      onCreated(account);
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
      setSending(false);
    }
  }

  return (
    <div className="admin-dialog">
      <Modal
        title="Tạo Admin"
        description="Admin đăng nhập ngay bằng e-mail và mật khẩu đặt ở đây."
        busy={sending}
        returnFocus={returnFocus}
        onClose={onClose}
      >
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <form noValidate onSubmit={handleSubmit}>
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
          <div className="modal-actions">
            <button
              type="button"
              className="button button-secondary"
              disabled={sending}
              onClick={onClose}
            >
              Hủy
            </button>
            <button type="submit" className="button" disabled={sending}>
              {sending ? 'Đang tạo…' : 'Tạo Admin'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminAccountsPage() {
  const { status, data, error, reload } = useApi(listAdminAccounts);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState('');
  const openButton = useRef(null);

  function handleCreated(account) {
    setCreating(false);
    setCreated(`Đã tạo tài khoản Admin ${account.name} (${account.email}).`);
    reload();
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tài khoản Admin</h1>
          <p>Superadmin tạo tài khoản quản lý studio; không xử lý booking.</p>
        </div>
        <button
          ref={openButton}
          type="button"
          className="button"
          onClick={() => {
            setCreated('');
            setCreating(true);
          }}
        >
          Tạo Admin
        </button>
      </div>
      <div role="status">{created && <p className="form-success">{created}</p>}</div>
      <AsyncView
        status={status}
        error={error}
        onRetry={reload}
        isEmpty={data?.accounts?.length === 0}
        emptyMessage="Chưa có tài khoản Admin. Tạo Admin đầu tiên để studio bắt đầu nhận booking."
        loadingMessage="Đang tải tài khoản Admin…"
      >
        <AccountList accounts={data?.accounts ?? []} />
      </AsyncView>
      {creating && (
        <CreateAdminDialog
          returnFocus={openButton}
          onClose={() => setCreating(false)}
          onCreated={handleCreated}
        />
      )}
    </>
  );
}
