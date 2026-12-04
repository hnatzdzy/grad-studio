-- Payments of the deposit and of the remainder, through the sandbox gateway.
-- Serves payments.md; gallery.md shows the remaining payments; notifications-admin.md reads them.

CREATE TABLE payments (
  id               text PRIMARY KEY CHECK (id ~ '^pay-[0-9]+$'),
  booking_code     text NOT NULL REFERENCES bookings (code),
  type             text NOT NULL CHECK (type IN ('deposit', 'remaining')),
  amount           integer NOT NULL CHECK (amount > 0),
  status           text NOT NULL DEFAULT 'Chờ thanh toán'
    CHECK (status IN ('Chờ thanh toán', 'Đã thanh toán', 'Thất bại')),
  created_at       timestamptz NOT NULL,
  expires_at       timestamptz NOT NULL,
  settled_at       timestamptz,
  -- The gateway's own reference and what it answered, kept to apply a result only once (R8).
  gateway_ref      text UNIQUE,
  gateway_response jsonb,
  CHECK (expires_at > created_at),
  CHECK ((status = 'Chờ thanh toán') = (settled_at IS NULL))
);
CREATE INDEX payments_booking_idx ON payments (booking_code);

-- pay-1 is the first payment the API makes on a fresh seed (the seed holds pay-9001 to pay-9005).
CREATE SEQUENCE payment_number_seq START 1;
