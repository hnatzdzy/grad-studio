-- One-time replacement of request-time restoreGatewayDeadlines.
-- Never reset a terminal outcome or touch its reconciliation payload.
DO $$
DECLARE
  payment record;
  stamp text;
  deadline timestamptz;
BEGIN
  FOR payment IN
    SELECT * FROM payments WHERE status = 'Chờ thanh toán' FOR UPDATE
  LOOP
    deadline := payment.gateway_expires_at;
    IF deadline IS NULL AND payment.provider = 'vnpay' THEN
      -- Only canonical sandbox URLs persisted by our checkout creator are trusted.
      IF payment.gateway_response->>'redirectUrl' !~
        '^https://sandbox[.]vnpayment[.]vn/paymentv2/vpcpay[.]html[?]' THEN
        CONTINUE;
      END IF;
      stamp := substring(payment.gateway_response->>'redirectUrl'
        FROM '[?&]vnp_ExpireDate=([0-9]{14})(&|$)');
      IF stamp IS NULL THEN CONTINUE; END IF;
      BEGIN
        deadline := make_timestamptz(
          substring(stamp, 1, 4)::int, substring(stamp, 5, 2)::int,
          substring(stamp, 7, 2)::int, substring(stamp, 9, 2)::int,
          substring(stamp, 11, 2)::int, substring(stamp, 13, 2)::int,
          'Asia/Ho_Chi_Minh');
      EXCEPTION WHEN data_exception THEN
        -- A malformed legacy URL must not prevent upgrading the rest of the database.
        CONTINUE;
      END;
    END IF;
    IF deadline IS NOT NULL THEN
      UPDATE payments SET gateway_expires_at = deadline,
        expires_at = CASE WHEN deadline > created_at THEN deadline ELSE expires_at END
      WHERE id = payment.id AND status = 'Chờ thanh toán'
        AND (gateway_expires_at IS DISTINCT FROM deadline OR
          (deadline > created_at AND expires_at IS DISTINCT FROM deadline));
    END IF;
  END LOOP;
END $$;
