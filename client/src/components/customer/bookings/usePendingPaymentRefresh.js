import { useEffect, useState } from 'react';
import { getPayment } from '../../../api/payments.js';

// Re-read the server's decision: browser time never confirms or fails a payment.
export function usePendingPaymentRefresh(booking, reload) {
  const [failure, setFailure] = useState(null);
  useEffect(() => {
    const pending = booking?.payments.filter((p) => p.status === 'Chờ thanh toán') ?? [];
    if (!pending.length) return;
    const controller = new AbortController();
    let running = false;
    let changed = false;
    async function check() {
      if (running || changed || controller.signal.aborted || document.hidden) return;
      running = true;
      try {
        const results = await Promise.all(pending.map((p) => getPayment(p.id, controller.signal)));
        if (controller.signal.aborted) return;
        setFailure(null);
        if (results.some(({ payment }, i) => payment.status !== pending[i].status)) {
          changed = true;
          reload();
        }
      } catch (error) {
        if (!controller.signal.aborted) setFailure({ booking, error });
      } finally {
        running = false;
      }
    }
    void check();
    const timer = setInterval(check, 15000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [booking, reload]);
  return failure?.booking === booking ? failure.error : null;
}
