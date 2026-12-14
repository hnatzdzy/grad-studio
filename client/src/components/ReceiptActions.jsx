import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApi } from '../api/useApi.js';
import { loadReceipts } from '../api/receipts.js';
import AsyncView from './AsyncView.jsx';
import './ReceiptActions.css';

export function useBookingReceipts(booking) {
  const code = booking.code;
  const paid = booking.payments.filter((p) => p.status === 'Đã thanh toán');
  const key = paid.length ? booking.status + paid.map((p) => p.id).join(',') : '';

  const load = useCallback(
    () => (key ? loadReceipts(code) : Promise.resolve({ receipts: [] })),
    [key, code],
  );
  const state = useApi(load);
  // Render errors once, even if both parts have been paid.
  return { ...state, first: paid[0]?.id };
}

const stamp = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
function Preview({ entry, close, print }) {
  const modal = useRef(null);
  useLayoutEffect(() => {
    const node = modal.current;
    node.showModal();
    const frame = print ? requestAnimationFrame(() => window.print()) : null;
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      node.close();
    };
  }, [print]);
  const facts = [
    ['Mã booking', entry.bookingCode],
    ['Khách hàng', entry.customerName],
    ['Gói chụp', entry.packageName],
    ['Cổng thanh toán', entry.provider === 'vnpay' ? 'VNPay' : 'ZaloPay'],
    ['Mã giao dịch', entry.transactionId],
    ['Thời gian ghi nhận', stamp.format(new Date(entry.settledAt)) + ' (GMT+7)'],
  ];
  return createPortal(
    <dialog ref={modal} className="gs-receipt" aria-labelledby="receipt-title" onCancel={close}>
      <div className="receipt-paper">
        <div className="receipt-head">
          <span>
            Grad<i>Studio</i>
          </span>
          <span>{entry.receiptId}</span>
        </div>
        <h2 id="receipt-title">Biên nhận thanh toán</h2>
        <div className="receipt-amount">
          <span>{entry.type === 'deposit' ? 'Tiền cọc 30%' : 'Phần còn lại 70%'}</span>
          <strong>{entry.amount.toLocaleString('vi-VN')}đ</strong>
        </div>
        <dl>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {entry.notice === 'retained' && (
          <p className="receipt-note">
            Tiền cọc được bảo lưu. Lịch chưa được giữ do trùng giờ. Studio sẽ liên hệ để đổi lịch.
          </p>
        )}
        {entry.notice === 'cancelled' && (
          <p className="receipt-note">
            Booking đã hủy. Biên nhận ghi số tiền đã thu. Vui lòng liên hệ studio để kiểm tra tình
            trạng hoàn tiền.
          </p>
        )}
        <p className="receipt-disclaimer">Biên nhận thanh toán, không phải hóa đơn VAT.</p>
        <div className="receipt-controls">
          <button type="button" onClick={close}>
            Đóng
          </button>
          <button type="button" onClick={() => window.print()}>
            In hoặc lưu PDF
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

export default function ReceiptActions({ payment, state }) {
  const [open, setOpen] = useState(null);
  if (payment.status !== 'Đã thanh toán' || state.error?.status === 404) return null;
  if (state.status !== 'ready' && state.first !== payment.id) return null;
  const entry = state.data?.receipts.find((e) => e.paymentId === payment.id);
  return (
    <AsyncView
      status={state.status}
      error={state.error}
      onRetry={state.reload}
      loadingMessage="Đang kiểm tra biên nhận…"
    >
      {entry ? (
        <div className="receipt-actions">
          <button type="button" onClick={() => setOpen('view')}>
            Xem biên nhận
          </button>
          <button
            type="button"
            onClick={() => setOpen('print')}
            aria-description="Chọn Lưu dưới dạng PDF trong hộp thoại in"
          >
            Tải biên nhận
          </button>
          {open && <Preview entry={entry} print={open === 'print'} close={() => setOpen(null)} />}
        </div>
      ) : (
        <p className="receipt-unavailable">Chưa đủ dữ liệu xác minh để cấp biên nhận.</p>
      )}
    </AsyncView>
  );
}
