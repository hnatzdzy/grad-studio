import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { ROLE_HOME } from '../../auth/roles.js';

// K4, step G2. Fields, limits and messages follow docs/api/auth.md.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ email, password }) {
  const fields = {};
  const trimmed = email.trim();
  if (!trimmed) fields.email = 'Nhập e-mail.';
  else if (trimmed.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL_PATTERN.test(trimmed)) fields.email = 'E-mail không đúng định dạng.';
  if (!password) fields.password = 'Nhập mật khẩu.';
  else if (password.length > 100) fields.password = 'Mật khẩu tối đa 100 ký tự.';
  return fields;
}

// Only a path inside the app may be a "next" target, never another site.
function safeNext(next) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null;
  if (next.startsWith('/dang-nhap')) return null;
  return next;
}

export default function LoginPage() {
  const { status, user, signIn } = useAuth();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));

  const [values, setValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  if (status === 'signedIn') {
    return <Navigate to={next ?? ROLE_HOME[user.role]} replace />;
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
    if (Object.keys(errors).length > 0) return;

    setSending(true);
    try {
      await signIn(values.email.trim(), values.password);
      // Signed in: the next render redirects to `next` or to the role's home.
    } catch (error) {
      setFieldErrors(error.fields ?? {});
      setFormError(error.message);
      setSending(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="login-title">
      <h1 id="login-title">Đăng nhập</h1>
      <p>Dùng tài khoản studio đã cấp cho bạn.</p>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <form noValidate onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="login-email">E-mail</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            value={values.email}
            onChange={handleChange}
            aria-invalid={fieldErrors.email ? 'true' : undefined}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
          />
          {fieldErrors.email && (
            <p id="login-email-error" className="field-error">
              {fieldErrors.email}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="login-password">Mật khẩu</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            aria-invalid={fieldErrors.password ? 'true' : undefined}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
          />
          {fieldErrors.password && (
            <p id="login-password-error" className="field-error">
              {fieldErrors.password}
            </p>
          )}
        </div>
        <button type="submit" className="button" disabled={sending}>
          {sending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </section>
  );
}
