import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { signInDestination } from '../../auth/roles.js';
import { authLink, emailError, focusFirstError, safeNext } from '../../auth/authForm.js';
import GoogleLogin from '../../components/auth/GoogleLogin.jsx';
import AuthScene, { AuthField, AuthIcon, AuthNotice } from '../../components/auth/AuthScene.jsx';

function validate(values) {
  const fields = {};
  const email = emailError(values.email);
  if (email) fields.email = email;
  if (!values.password) fields.password = 'Nhập mật khẩu.';
  else if (values.password.length > 100) fields.password = 'Mật khẩu tối đa 100 ký tự.';
  return fields;
}

export default function LoginPage() {
  const { status, user, signIn, retry, error, byUser, completeSignOut } = useAuth();
  const [params] = useSearchParams();
  const { state } = useLocation();
  const next = safeNext(params.get('next'));
  const [showSignedOut] = useState(Boolean(byUser));
  const [showExpired] = useState(Boolean(state?.sessionExpired));
  const [values, setValues] = useState({ email: state?.registeredEmail ?? '', password: '' });
  const [fields, setFields] = useState({});
  const [failure, setFailure] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const formRef = useRef(null);

  useEffect(() => {
    if (byUser) completeSignOut();
  }, [byUser, completeSignOut]);
  if (status === 'signedIn') return <Navigate to={signInDestination(user.role, next)} replace />;

  function change(event) {
    const updated = { ...values, [event.target.name]: event.target.value };
    setValues(updated);
    setFailure(null);
    if (submitted) setFields(validate(updated));
  }
  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const invalid = validate(values);
    setFields(invalid);
    setSubmitted(true);
    setFailure(null);
    if (Object.keys(invalid).length) {
      focusFirstError(formRef.current, invalid);
      return;
    }
    pending.current = true;
    setSending(true);
    try {
      await signIn(values.email.trim(), values.password);
    } catch (problem) {
      setFields(problem.fields ?? {});
      setFailure(problem);
      focusFirstError(formRef.current, problem.fields ?? {});
    } finally {
      pending.current = false;
      setSending(false);
    }
  }
  return (
    <AuthScene title="Đăng nhập">
      {status === 'checking' ? (
        <div className="auth-form" aria-busy="true">
          <p role="status">Đang kiểm tra đăng nhập…</p>
        </div>
      ) : status === 'error' ? (
        <div className="auth-form">
          <AuthNotice error>
            <p>{error.message}</p>
            <button className="auth-retry" type="button" onClick={retry}>
              Thử lại
            </button>
          </AuthNotice>
        </div>
      ) : (
        <>
          <form
            className="auth-form"
            noValidate
            onSubmit={submit}
            ref={formRef}
            aria-busy={sending}
          >
            {!submitted && state?.registeredEmail && (
              <AuthNotice>Đã tạo tài khoản. Đăng nhập để tiếp tục.</AuthNotice>
            )}
            {!submitted && !state?.registeredEmail && !next && showSignedOut && (
              <AuthNotice>Bạn đã đăng xuất.</AuthNotice>
            )}
            {!submitted && !state?.registeredEmail && next && showExpired && (
              // The server refused the stored token: an error, not a success message.
              <AuthNotice error>
                <p>
                  Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại. Xong bạn sẽ quay lại trang vừa
                  mở.
                </p>
              </AuthNotice>
            )}
            {!submitted && !state?.registeredEmail && next && !showExpired && (
              <AuthNotice>Đăng nhập để tiếp tục. Xong bạn sẽ quay lại trang vừa mở.</AuthNotice>
            )}
            {failure && (
              <AuthNotice error>
                <p>{failure.message}</p>
                {(failure.status === 0 || failure.status >= 500) && (
                  <button className="auth-retry" type="submit" disabled={sending}>
                    Thử lại
                  </button>
                )}
              </AuthNotice>
            )}
            <AuthField
              id="login-email"
              name="email"
              label="E-mail"
              icon="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              placeholder="ten@gradstudio.vn"
              value={values.email}
              onChange={change}
              error={fields.email}
              readOnly={sending}
            />
            <AuthField
              id="login-password"
              name="password"
              label="Mật khẩu"
              icon="password"
              password
              autoComplete="current-password"
              value={values.password}
              onChange={change}
              error={fields.password}
              readOnly={sending}
            />
            <button className="auth-submit" type="submit" disabled={sending}>
              <AuthIcon kind="aperture" />
              {sending ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </button>
          </form>
          {status === 'signedOut' && <GoogleLogin />}
          <p className="auth-switch">
            Chưa có tài khoản? <Link to={authLink('/dang-ky', next)}>Đăng ký</Link>
          </p>
        </>
      )}
    </AuthScene>
  );
}
