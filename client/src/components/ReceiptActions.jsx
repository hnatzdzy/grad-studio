import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApi } from '../api/useApi.js';
import { loadReceipts } from '../api/receipts.js';
import AsyncView from './AsyncView.jsx';
import './ReceiptActions.css';
import { amountInWords } from './amountInWords.js';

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
function ReceiptDetails({ rows }) {
  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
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
    ['Người thanh toán', entry.customerName],
    ['Mã đặt lịch', entry.bookingCode],
    ['Gói dịch vụ', entry.packageName],
  ];
  const payment = [
    ['Cổng thanh toán', entry.provider === 'vnpay' ? 'VNPay' : 'ZaloPay'],
    ['Mã giao dịch', entry.transactionId],
    ['Thời gian ghi nhận', stamp.format(new Date(entry.settledAt)) + ' (GMT+7)'],
  ];
  const amount = entry.amount.toLocaleString('vi-VN') + 'đ';
  return createPortal(
    <dialog ref={modal} className="gs-receipt" aria-labelledby="receipt-title" onCancel={close}>
      <div className="receipt-paper">
        <div className="receipt-head">
          <span>
            Grad<i>Studio</i>
          </span>
          <span>
            Số biên nhận <b>{entry.receiptId}</b>
          </span>
        </div>
        <h2 id="receipt-title">Biên nhận thanh toán</h2>
        <p className="receipt-confirmed">Đã nhận tiền</p>
        <ReceiptDetails rows={facts} />
        <div className="receipt-lines">
          <div>
            <span>Nội dung thu</span>
            <span>Số tiền (VND)</span>
          </div>
          <div>
            <span>{entry.type === 'deposit' ? 'Tiền cọc 30%' : 'Phần còn lại 70%'}</span>
            <span>{amount}</span>
          </div>
          <div className="receipt-amount">
            <b>Tổng tiền đã nhận</b>
            <strong>{amount}</strong>
          </div>
        </div>
        <p className="receipt-words">
          <b>Bằng chữ</b> · {amountInWords(entry.amount)}
        </p>
        <ReceiptDetails rows={payment} />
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
        <p className="receipt-issuer">GradStudio xác nhận đã nhận khoản thanh toán trên.</p>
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
