import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { createPayment } from '../../../api/payments.js';
import { useAuth } from '../../../auth/useAuth.js';
import { useViewToken } from '../useViewToken.js';

// A ref guards the POST even before React has rendered the disabled button. Never
// redirect a later visit/session using an answer from the one that started the payment.
export function usePaymentStart(code) {
  const { key } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const view = useViewToken(key);
  const pending = useRef(null);
  const [state, setState] = useState(null);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [key, user, code],
  );

  async function start(type) {
    if (pending.current || !code) return;
    const token = view.capture();
    const controller = new AbortController();
    pending.current = controller;
    setState({ key, user, status: 'starting', error: null });
    try {
      const { redirectUrl } = await createPayment(code, type, controller.signal);
      if (!view.isCurrent(token)) return;
      // PA#3's documented redirect is a path inside the app, supplied by the API.
      if (
        typeof redirectUrl !== 'string' ||
        !redirectUrl.startsWith('/') ||
        redirectUrl.startsWith('//')
      )
        throw new Error('Chưa mở được trang thanh toán. Vui lòng tải lại booking.');
      navigate(redirectUrl);
    } catch (error) {
      if (error.name !== 'AbortError' && view.isCurrent(token))
        setState({ key, user, status: 'error', error });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }
  const current = state?.key === key && state?.user === user ? state : null;
  return { status: current?.status ?? 'idle', error: current?.error ?? null, start };
}
