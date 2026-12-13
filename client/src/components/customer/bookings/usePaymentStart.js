import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { createPayment, listPaymentProviders, sandboxUrl } from '../../../api/payments.js';
import { useAuth } from '../../../auth/useAuth.js';
import { useViewToken } from '../useViewToken.js';

// A ref guards the POST even before React has rendered the disabled button. Never
// redirect a later visit/session using an answer from the one that started the payment.
// F9 opts out of conflict navigation to render the original ApiError beside its draft.
export function usePaymentStart(code, { navigateOnConflict = true } = {}) {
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

  async function start(type, provider) {
    if (pending.current || !code) return;
    const token = view.capture();
    const controller = new AbortController();
    pending.current = controller;
    setState({ key, user, code, status: 'starting', error: null });
    try {
      if (!provider) {
        const { providers } = await listPaymentProviders(controller.signal);
        if (controller.signal.aborted || !view.isCurrent(token)) return;
        if (!(providers.length === 1 && providers[0].id === 'mock' && providers[0].available)) {
          const choices = providers.filter(({ id }) => id === 'vnpay' || id === 'zalopay');
          if (!choices.length) throw new Error('Chưa tải được cổng thanh toán. Vui lòng thử lại.');
          setState({ key, user, code, status: 'choosing', type, providers: choices });
          return;
        }
      }
      const { redirectUrl } = await createPayment(code, type, provider, controller.signal);
      if (controller.signal.aborted || !view.isCurrent(token)) return;
      if (sandboxUrl(redirectUrl, provider)) {
        window.location.assign(redirectUrl);
        return;
      }
      // PA#3's local mock remains usable; all external redirects are allowlisted.
      if (
        provider ||
        typeof redirectUrl !== 'string' ||
        !redirectUrl.startsWith('/') ||
        redirectUrl.startsWith('//')
      )
        throw new Error('Chưa mở được trang thanh toán. Vui lòng tải lại booking.');
      navigate(redirectUrl);
    } catch (error) {
      if (controller.signal.aborted || error.name === 'AbortError' || !view.isCurrent(token))
        return;
      const { paymentId, expiresAt } = error.details ?? {};
      if (
        navigateOnConflict &&
        error.status === 409 &&
        /^pay-[0-9]+$/.test(paymentId) &&
        expiresAt
      ) {
        // The payment page fetches the attempt again before offering its checkout link.
        // Use the local route so a conflicting provider selection cannot redirect the browser.
        navigate(`/thanh-toan-thu/${paymentId}`);
        return;
      }
      setState({ key, user, code, status: 'error', error });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }
  const current = state?.key === key && state?.user === user && state?.code === code ? state : null;
  const choice =
    current?.status === 'choosing'
      ? {
          type: current.type,
          providers: current.providers,
          cancel: () => setState(null),
          choose(provider) {
            if (current.providers.some(({ id, available }) => id === provider && available))
              void start(current.type, provider);
          },
        }
      : null;
  return { status: current?.status ?? 'idle', error: current?.error ?? null, start, choice };
}
