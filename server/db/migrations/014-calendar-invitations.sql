-- The connection row is also the opt-in switch. A seed removes it with the user.
CREATE TABLE calendar_connection (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  owner_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  studio text NOT NULL,
  ciphertext text NOT NULL
);
CREATE TABLE calendar_grants (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  owner_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  state_hash text NOT NULL,
  browser_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed boolean NOT NULL DEFAULT false
);
CREATE TABLE calendar_outbox (
  booking_code text PRIMARY KEY REFERENCES bookings(code) ON DELETE CASCADE,
  studio text NOT NULL,
  recipient text NOT NULL,
  revision bigint NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','error','cancelled')),
  attempts integer NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX calendar_pending ON calendar_outbox(due_at) WHERE status='pending';

-- No outbound I/O. Only a real confirmation creates work. Keep the original
-- calendar and attendee across revisions, including changes while disconnected.
CREATE FUNCTION calendar_transition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME='booking_items' THEN
    UPDATE calendar_outbox SET status='pending',revision=revision+1,attempts=0,due_at=now()
      WHERE booking_code=NEW.booking_code AND EXISTS (
        SELECT 1 FROM bookings WHERE code=NEW.booking_code AND status='Đã đặt lịch');
  ELSIF NEW.status='Đã đặt lịch' AND OLD.status='Chờ cọc 30%' THEN
    INSERT INTO calendar_outbox(booking_code,studio,recipient)
    SELECT NEW.code,c.studio,u.email FROM calendar_connection c JOIN users u ON u.id=NEW.customer_id
    ON CONFLICT DO NOTHING;
  ELSIF NEW.status='Đã hủy' AND OLD.status='Đã đặt lịch' THEN
    UPDATE calendar_outbox SET status='pending',revision=revision+1,attempts=0,due_at=now()
      WHERE booking_code=NEW.code;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER calendar_status AFTER UPDATE OF status ON bookings
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status) EXECUTE FUNCTION calendar_transition();
CREATE TRIGGER calendar_schedule AFTER UPDATE OF start_at,end_at ON booking_items
  FOR EACH ROW WHEN (OLD.start_at IS DISTINCT FROM NEW.start_at OR OLD.end_at IS DISTINCT FROM NEW.end_at)
  EXECUTE FUNCTION calendar_transition();
