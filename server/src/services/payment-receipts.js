import { notFound, forbidden } from '../errors.js';
import { vnIso } from '../time.js';
import * as repo from '../repositories/payment-receipts.js';

// Only the verified settlement path stores provider success fields on a paid row.
// A late reconciliation entry or a legacy status alone is insufficient.
function transaction(p) {
  const g = p.gateway_response;
  if (!p.gateway_ref || !g || g.lateReceipt) return null;
  if (
    p.provider === 'vnpay' &&
    g.vnp_TxnRef === p.gateway_ref &&
    g.vnp_ResponseCode === '00' &&
    g.vnp_TransactionStatus === '00' &&
    typeof g.vnp_Amount === 'string' &&
    /^\d{1,14}$/.test(g.vnp_Amount) &&
    Number(g.vnp_Amount) === p.amount * 100 &&
    typeof g.vnp_SecureHash === 'string' &&
    /^[a-f0-9]{128}$/i.test(g.vnp_SecureHash)
  )
    return g.vnp_TransactionNo;
  if (p.provider === 'zalopay' && g.returnCode === 1 && g.amount === p.amount)
    return g.transactionId;
  return null;
}
export async function receipts(db, code, user) {
  const rows = await repo.readReceipts(db, code, user);
  if (!rows.length) {
    if (await repo.exists(db, code)) throw forbidden();
    throw notFound();
  }
  const result = [];
  for (const p of rows) {
    const transactionId = transaction(p);
    if (typeof transactionId !== 'string' || !/^\d{1,30}$/.test(transactionId)) continue;
    const notice =
      p.booking_status === 'Đã hủy'
        ? 'cancelled'
        : p.type === 'deposit' && p.booking_status === 'Chờ cọc 30%'
          ? 'retained'
          : null;
    result.push({
      receiptId: 'BN-' + p.id,
      paymentId: p.id,
      bookingCode: p.code,
      customerName: p.name,
      packageName: p.package_name,
      type: p.type,
      amount: p.amount,
      provider: p.provider,
      transactionId,
      settledAt: vnIso(p.settled_at),
      notice,
    });
  }
  return result;
}
