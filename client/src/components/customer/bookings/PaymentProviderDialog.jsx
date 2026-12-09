import { useEffect, useId, useRef } from 'react';
import { keepDialogTabFocus } from '../../keepDialogTabFocus.js';
import { clock, day, money } from './BookingParts.jsx';
import vnpayLogo from '../../../assets/payments/vnpay.svg';
import zalopayLogo from '../../../assets/payments/zalopay.svg';

const methodNames = { vnpay: 'VNPay', zalopay: 'ZaloPay' };
const methodLogos = { vnpay: vnpayLogo, zalopay: zalopayLogo };
const methodDescriptions = {
  vnpay: 'Thanh toán qua cổng VNPay',
  zalopay: 'Thanh toán bằng ví ZaloPay',
};

export default function PaymentProviderDialog({ choice, booking }) {
  const dialog = useRef(null);
  const titleId = useId();
  const deposit = choice.type === 'deposit';
  const start = booking.items
    ?.map(({ start }) => start)
    .filter(Boolean)
    .sort()[0];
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
      <div className="f7-provider-header">
        <p className="f7-provider-eyebrow">
          {deposit ? 'Thanh toán cọc 30%' : 'Thanh toán còn lại 70%'}
        </p>
        <button
          type="button"
          className="f7-provider-close"
          aria-label="Đóng"
          onClick={choice.cancel}
        >
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <h2 id={titleId}>Chọn phương thức thanh toán</h2>
      <div className="f7-provider-summary">
        <div>
          <strong>{booking.code}</strong>
          <p>{booking.shootType}</p>
          <p className="f7-provider-date">
            {day(start)}
            {start && `, lúc ${clock(start)}`}
          </p>
        </div>
        <div className="f7-provider-amount">
          <p>{deposit ? 'Số tiền cọc' : 'Số tiền còn lại'}</p>
          <strong>{money(deposit ? booking.deposit : booking.remaining)}</strong>
        </div>
      </div>
      <p className="f7-provider-hint">Chọn một cổng để tiếp tục thanh toán.</p>
      <div className="f7-stack">
        {choice.providers.map(({ id, available }) => (
          <button
            key={id}
            type="button"
            className="f7-provider-option"
            disabled={!available}
            onClick={() => choice.choose(id)}
          >
            <span className="f7-provider-logo">
              <img src={methodLogos[id]} alt="" />
            </span>
            <span className="f7-provider-copy">
              <strong>{methodNames[id]}</strong>
              <span>{available ? methodDescriptions[id] : 'Chưa cấu hình'}</span>
            </span>
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="m9 5 7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    </dialog>
  );
}
