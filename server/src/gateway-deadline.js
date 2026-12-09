// Recover only the timestamp on a checkout URL previously persisted by this server.
export function vnpayDeadline(value) {
  try {
    const url = new URL(value);
    if (
      url.origin !== 'https://sandbox.vnpayment.vn' ||
      url.pathname !== '/paymentv2/vpcpay.html' ||
      url.username ||
      url.password
    )
      return null;
    const parts = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(
      url.searchParams.get('vnp_ExpireDate'),
    );
    if (!parts) return null;
    const [, year, month, day, hour, minute, second] = parts;
    const deadline = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`);
    return Number.isFinite(deadline.getTime()) ? deadline : null;
  } catch {
    return null;
  }
}

// APP_NOW remains the seed/business clock; external deadlines use the captured real clock.
// Recognizing a legacy link is read-only. Migration 010 owns persisted metadata backfill.
export function gatewayDeadline(payment) {
  return (
    payment.gateway_expires_at ??
    (payment.provider === 'vnpay' ? vnpayDeadline(payment.gateway_response?.redirectUrl) : null)
  );
}

export function paymentExpired(payment, appNow, realNow) {
  const deadline = gatewayDeadline(payment);
  return payment.expires_at <= appNow || Boolean(deadline && deadline <= realNow);
}
