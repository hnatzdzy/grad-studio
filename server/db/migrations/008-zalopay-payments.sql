ALTER TABLE payments
  ADD COLUMN provider text NOT NULL DEFAULT 'vnpay' CHECK (provider IN ('vnpay', 'zalopay')),
  ADD COLUMN gateway_expires_at timestamptz;
