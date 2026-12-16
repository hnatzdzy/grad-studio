import { useCallback, useEffect, useRef, useState } from 'react';
import { loadGoogleIdentity } from '../../auth/googleIdentity.js';
import { googleChallenge, googleLogin } from '../../api/auth.js';
import { useAuth } from '../../auth/useAuth.js';
import { AuthField, AuthNotice } from './AuthScene.jsx';
import './GoogleLogin.css';

export default function GoogleLogin({ registration = false }) {
  const [round, setRound] = useState(0);
  return (
    <GoogleAttempt
      key={round}
      registration={registration}
      restarted={round > 0}
      restart={() => setRound((n) => n + 1)}
    />
  );
}

function canRestoreFocus(entry) {
  return document.activeElement === document.body || entry?.contains(document.activeElement);
}

function GoogleAttempt({ restart, restarted, registration }) {
  const entry = useRef(null);
  const retry = useRef(null);
  const userInitiated = useRef(restarted);
  const { acceptSession } = useAuth();
  const target = useRef(null);
  const form = useRef(null);
  const pending = useRef(false);
  const alive = useRef(false);
  const credential = useRef('');
  const [step, setStep] = useState('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  const submit = useCallback(
    async (values) => {
      if (!alive.current || pending.current) return;
      userInitiated.current = true;
      pending.current = true;
      setBusy(true);
      setError(null);
      try {
        const data = await googleLogin({ credential: credential.current, ...values });
        if (!alive.current) return;
        if (data.step) setStep(data.step);
        else acceptSession(data);
      } catch (e) {
        if (!alive.current) return;
        const wrongPassword =
          e.status === 401 && values?.password !== undefined && e.fields?.password;
        if (values && (e.status === 400 || wrongPassword)) {
          setFields(e.fields);
          if (canRestoreFocus(entry.current))
            form.current?.elements.namedItem(Object.keys(e.fields)[0])?.focus();
        } else {
          setError(e.message);
          setStep('error');
        }
      } finally {
        pending.current = false;
        if (alive.current) setBusy(false);
      }
    },
    [acceptSession],
  );
  useEffect(() => {
    alive.current = true;
    const controller = new AbortController();
    const node = target.current;
    async function load() {
      const data = await googleChallenge(controller.signal);
      if (controller.signal.aborted) return;
      if (!data.enabled) {
        setStep('disabled');
        return;
      }
      const gis = await loadGoogleIdentity();
      if (controller.signal.aborted) return;
      gis.initialize({
        client_id: data.clientId,
        nonce: data.nonce,
        auto_select: false,
        callback: (result) => {
          if (controller.signal.aborted || !result.credential || pending.current) return;
          credential.current = result.credential;
          submit();
        },
      });
      gis.renderButton(node, {
        theme: 'outline',
        size: 'large',
        text: registration ? 'signup_with' : 'signin_with',
        shape: 'pill',
        locale: 'vi',
        width: Math.min(400, Math.floor(node.clientWidth)),
      });
      setStep('ready');
    }
    Promise.resolve()
      .then(() => {
        if (!controller.signal.aborted) return load();
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e.status === 404) {
          setStep('disabled');
          return;
        }
        setError(e.message);
        setStep('error');
      });
    return () => {
      alive.current = false;
      controller.abort();
      credential.current = '';
      node?.replaceChildren();
    };
  }, [submit, registration]);
  useEffect(() => {
    if (!userInitiated.current || !canRestoreFocus(entry.current)) return;
    if (step === 'error') retry.current?.focus();
    if (step === 'profile' || step === 'link') form.current?.querySelector('input')?.focus();
    if (step === 'ready') {
      // GIS can attach its iframe asynchronously. Keep Tab next to the chooser while it loads.
      const host = target.current;
      (host?.querySelector('button, iframe, [tabindex="0"]') ?? host)?.focus();
    }
  }, [step]);
  if (step === 'disabled') return null;
  const profile = step === 'profile';
  function finish(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const invalid = {};
    if (profile) {
      if (!values.name.trim() || values.name.trim().length > 100)
        invalid.name = 'Nhập họ và tên tối đa 100 ký tự.';
      if (!/^0[0-9]{9}$/.test(values.phone.trim()))
        invalid.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
    } else if (!values.password || values.password.length > 100)
      invalid.password = 'Nhập mật khẩu hiện tại.';
    setFields(invalid);
    const first = Object.keys(invalid)[0];
    if (first) event.currentTarget.elements.namedItem(first).focus();
    else submit(values);
  }
  return (
    <div className="google-entry" ref={entry}>
      <div className="google-divider">hoặc</div>
      <div
        className="google-host"
        ref={target}
        tabIndex={-1}
        role="group"
        aria-label={registration ? 'Đăng ký bằng Google' : 'Đăng nhập Google'}
        hidden={step !== 'ready' && step !== 'loading'}
        inert={busy}
      />
      {step === 'loading' && (
        <p className="auth-intro" role="status">
          Đang kiểm tra Google…
        </p>
      )}
      {busy && (
        <p className="auth-intro" role="status">
          Đang xác minh…
        </p>
      )}
      {error && (
        <div>
          <AuthNotice error>
            <p>{error}</p>
            <button ref={retry} className="auth-retry" type="button" onClick={restart}>
              Thử lại với Google
            </button>
          </AuthNotice>
        </div>
      )}
      {(profile || step === 'link') && (
        <form className="google-complete" ref={form} onSubmit={finish} noValidate>
          <p className="auth-intro">
            {profile
              ? 'Bổ sung thông tin để studio liên hệ khi bạn đặt lịch.'
              : 'Email Google đã có tài khoản. Nhập mật khẩu GradStudio để liên kết.'}
          </p>
          {profile ? (
            <>
              <AuthField
                id="google-name"
                icon="name"
                label="Họ và tên"
                name="name"
                autoComplete="name"
                error={fields.name}
                readOnly={busy}
              />
              <AuthField
                id="google-phone"
                icon="phone"
                label="Số điện thoại"
                name="phone"
                autoComplete="tel"
                type="tel"
                error={fields.phone}
                readOnly={busy}
              />
            </>
          ) : (
            <AuthField
              id="google-password"
              icon="password"
              label="Mật khẩu GradStudio"
              name="password"
              password
              autoComplete="current-password"
              error={fields.password}
              readOnly={busy}
            />
          )}
          <button className="auth-submit" type="submit" disabled={busy}>
            {profile ? 'Hoàn tất đăng ký' : 'Liên kết và đăng nhập'}
          </button>
          <button type="button" className="auth-retry" disabled={busy} onClick={restart}>
            Hủy
          </button>
        </form>
      )}
    </div>
  );
}
