import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { register } from '../../api/auth.js';
import { useAuth } from '../../auth/useAuth.js';
import { signInDestination } from '../../auth/roles.js';
import { authLink, emailError, focusFirstError, safeNext } from '../../auth/authForm.js';
import GoogleLogin from '../../components/auth/GoogleLogin.jsx';
import AuthScene, { AuthField, AuthNotice } from '../../components/auth/AuthScene.jsx';

function validate(values) {
  const fields = {};
  if (!values.name.trim()) fields.name = 'Nhập họ và tên.';
  else if (values.name.trim().length > 100) fields.name = 'Họ và tên tối đa 100 ký tự.';
  const email = emailError(values.email);
  if (email) fields.email = email;
  if (!values.phone.trim()) fields.phone = 'Nhập số điện thoại.';
  else if (!/^0[0-9]{9}$/.test(values.phone.trim()))
    fields.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
  if (!values.password) fields.password = 'Nhập mật khẩu.';
  else if (values.password.length < 8 || values.password.length > 100)
    fields.password = 'Mật khẩu phải từ 8 đến 100 ký tự.';
  else if (!/[a-zA-Z]/.test(values.password) || !/[0-9]/.test(values.password))
    fields.password = 'Mật khẩu cần có cả chữ và số.';
  if (!values.confirm) fields.confirm = 'Nhập lại mật khẩu.';
  else if (values.confirm !== values.password) fields.confirm = 'Mật khẩu nhập lại chưa khớp.';
  return fields;
}

export default function RegisterPage() {
  const { status, user, error, retry } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [fields, setFields] = useState({});
  const [failure, setFailure] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const formRef = useRef(null);
  const abortRef = useRef(null);
  useEffect(() => () => abortRef.current?.abort(), []);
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
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await register(
        {
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          password: values.password,
        },
        controller.signal,
      );
      if (!controller.signal.aborted)
        navigate(authLink('/dang-nhap', next), {
          replace: true,
          state: { registeredEmail: values.email.trim() },
        });
    } catch (problem) {
      if (controller.signal.aborted) return;
      setFields(problem.fields ?? {});
      setFailure(problem);
      focusFirstError(formRef.current, problem.fields ?? {});
    } finally {
      pending.current = false;
      if (!controller.signal.aborted) setSending(false);
    }
  }
  return (
    <AuthScene title="Tạo tài khoản">
      {status === 'checking' ? (
        <div className="auth-form" aria-busy="true">
          <p role="status">Đang kiểm tra đăng nhập…</p>
        </div>
      ) : status === 'error' ? (
        <div className="auth-form">
          <AuthNotice error>
            <p>{error.message}</p>
            <button type="button" className="auth-retry" onClick={retry}>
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
            <p className="auth-intro">
              Dành cho khách đặt lịch chụp. Tài khoản Admin và nhân viên do studio cấp.
            </p>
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
              id="register-name"
              name="name"
              label="Họ và tên"
              icon="name"
              autoComplete="name"
              placeholder="Nguyễn Minh An"
              value={values.name}
              onChange={change}
              error={fields.name}
              readOnly={sending}
            />
            <AuthField
              id="register-email"
              name="email"
              label="E-mail"
              icon="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="ten@gmail.com"
              hint="Dùng để đăng nhập và nhận nhắc lịch."
              value={values.email}
              onChange={change}
              error={fields.email}
              readOnly={sending}
            />
            <AuthField
              id="register-phone"
              name="phone"
              label="Số điện thoại"
              icon="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0912345678"
              value={values.phone}
              onChange={change}
              error={fields.phone}
              readOnly={sending}
            />
            <AuthField
              id="register-password"
              name="password"
              label="Mật khẩu"
              icon="password"
              password
              autoComplete="new-password"
              hint="Ít nhất 8 ký tự, có cả chữ và số."
              value={values.password}
              onChange={change}
              error={fields.password}
              readOnly={sending}
            />
            <AuthField
              id="register-confirm"
              name="confirm"
              label="Nhập lại mật khẩu"
              icon="password"
              password
              autoComplete="new-password"
              value={values.confirm}
              onChange={change}
              error={fields.confirm}
              readOnly={sending}
            />
            <button className="auth-submit" type="submit" disabled={sending}>
              {sending ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
            </button>
          </form>
          {status === 'signedOut' && <GoogleLogin registration />}
          <p className="auth-switch">
            Đã có tài khoản? <Link to={authLink('/dang-nhap', next)}>Đăng nhập</Link>
          </p>
        </>
      )}
    </AuthScene>
  );
}
