import { useEffect, useId, useRef } from 'react';
import { keepDialogTabFocus } from '../../keepDialogTabFocus.js';
import { money } from './BookingParts.jsx';

const methodNames = { vnpay: 'VNPay', zalopay: 'ZaloPay' };

export default function PaymentProviderDialog({ choice, booking }) {
  const dialog = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="f7-provider-dialog"
      aria-labelledby={titleId}
      onKeyDown={keepDialogTabFocus}
      onCancel={(event) => {
        event.preventDefault();
        choice.cancel();
      }}
    >
      <h2 id={titleId}>Chọn cổng thanh toán</h2>
      <p>{money(choice.type === 'deposit' ? booking.deposit : booking.remaining)}</p>
      <div className="f7-stack">
        {choice.providers.map(({ id, available }) => (
          <button
            key={id}
            type="button"
            className="cu-button cu-button-outline cu-button-block f7-provider-option"
            disabled={!available}
            onClick={() => choice.choose(id)}
          >
            {methodNames[id]}
            {!available && <span>Chưa cấu hình</span>}
          </button>
        ))}
        <button type="button" className="cu-button cu-button-outline" onClick={choice.cancel}>
          Quay lại
        </button>
      </div>
    </dialog>
  );
}
