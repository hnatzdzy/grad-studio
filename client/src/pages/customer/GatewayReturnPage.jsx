import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { confirmGateway, confirmZaloPay } from '../../api/payments.js';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../../components/AsyncView.jsx';
import { F7Frame, Missing, paymentId } from '../../components/customer/bookings/BookingParts.jsx';

export default function GatewayReturnPage() {
  const { search } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pending = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', error: null });
  const params = new URLSearchParams(search);
  const references = params.getAll('apptransid');
  const zaloReference = references.length === 1 ? references[0] : null;
  const hasVnPay = params.has('vnp_TxnRef');
  const hasResult = (hasVnPay && references.length === 0) || (!hasVnPay && Boolean(zaloReference));

  useEffect(() => {
    if (!hasResult) return;
    let current = true;
    // Share one mutation across StrictMode's effect replay. A network retry is safe:
    // the server applies a signed result once and returns the payment ID on replay.
    if (
      !pending.current ||
      pending.current.search !== search ||
      pending.current.user !== user ||
      pending.current.attempt !== attempt
    ) {
      pending.current = {
        search,
        user,
        attempt,
        promise: zaloReference ? confirmZaloPay(zaloReference) : confirmGateway(search),
      };
    }
    pending.current.promise.then(
      (result) => {
        if (current) navigate('/ket-qua-thanh-toan/' + result.payment.id, { replace: true });
      },
      (error) => {
        if (!current) return;
        const id = error.details?.paymentId;
        if ([402, 409].includes(error.status) && paymentId.test(id ?? '')) {
          navigate('/ket-qua-thanh-toan/' + id, {
            replace: true,
            state: { paymentId: id, message: error.message },
          });
        } else setState({ status: 'error', error });
      },
    );
    return () => {
      current = false;
    };
  }, [search, user, attempt, hasResult, zaloReference, navigate]);

  return (
    <F7Frame
      back
      title="Xác nhận thanh toán"
      description="Studio đang kiểm tra kết quả với cổng thanh toán."
    >
      {!hasResult ? (
        <Missing noun="kết quả thanh toán" />
      ) : (
        <AsyncView
          {...state}
          loadingMessage="Đang xác minh kết quả thanh toán…"
          onRetry={() => {
            setState({ status: 'loading', error: null });
            setAttempt((value) => value + 1);
          }}
        />
      )}
    </F7Frame>
  );
}
