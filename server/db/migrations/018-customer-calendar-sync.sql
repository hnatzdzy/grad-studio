-- Customers now connect their own Google Calendar; the studio invitations of 014–016 stop.
-- Their rows stay as history under new names. Nothing reads or writes them any more.
DROP TRIGGER calendar_status ON bookings;
DROP TRIGGER calendar_schedule ON booking_items;
DROP FUNCTION calendar_transition();
ALTER TABLE calendar_connection RENAME TO legacy_studio_calendar;
ALTER TABLE calendar_grants RENAME TO legacy_studio_calendar_grants;
ALTER TABLE calendar_outbox RENAME TO legacy_studio_invitations;
ALTER INDEX calendar_pending RENAME TO legacy_studio_invitations_pending;

-- One row per customer who ever connected. calendar_id outlives a disconnect so that a
-- reconnect writes into the same GradStudio calendar. generation changes on every connect
-- and disconnect, so an answer for an older credential never touches a newer one.
CREATE TABLE calendar_links (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  calendar_id text,
  ciphertext text,
  generation bigint NOT NULL DEFAULT 1,
  reconnect_required boolean NOT NULL DEFAULT false
);
CREATE TABLE calendar_consents (
  state_hash text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  browser_hash text NOT NULL,
  expires_at timestamptz NOT NULL
);
-- The desired revision of each booking's event. Only the worker talks to Google.
CREATE TABLE calendar_events (
  booking_code text PRIMARY KEY REFERENCES bookings(code) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  revision bigint NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'synced', 'removed', 'error')),
  attempts integer NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX calendar_events_due ON calendar_events(due_at) WHERE status = 'pending';

-- No outbound I/O here: the payment or booking change commits whatever Google does later.
CREATE FUNCTION calendar_sync_transition() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  booking text;
BEGIN
  IF TG_TABLE_NAME = 'booking_items' THEN
    booking := COALESCE(NEW.booking_code, OLD.booking_code);
    UPDATE calendar_events SET status = 'pending', revision = revision + 1, attempts = 0, due_at = now()
      WHERE booking_code = booking AND status <> 'removed'
      AND EXISTS (SELECT 1 FROM bookings WHERE bookings.code = booking AND status = 'Đã đặt lịch');
  ELSIF NEW.status = 'Đã đặt lịch' AND OLD.status = 'Chờ cọc 30%' THEN
    INSERT INTO calendar_events (booking_code, user_id)
    SELECT NEW.code, NEW.customer_id FROM calendar_links
      WHERE user_id = NEW.customer_id AND ciphertext IS NOT NULL
    ON CONFLICT (booking_code) DO UPDATE SET status = 'pending',
      revision = calendar_events.revision + 1, attempts = 0, due_at = now();
  ELSIF NEW.status = 'Đã hủy' THEN
    UPDATE calendar_events SET status = 'pending', revision = revision + 1, attempts = 0, due_at = now()
      WHERE booking_code = NEW.code AND status <> 'removed';
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER calendar_sync_status AFTER UPDATE OF status ON bookings
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION calendar_sync_transition();
CREATE TRIGGER calendar_sync_schedule AFTER UPDATE OF start_at, end_at, label ON booking_items
  FOR EACH ROW WHEN (OLD.start_at IS DISTINCT FROM NEW.start_at OR OLD.end_at IS DISTINCT FROM NEW.end_at
    OR OLD.label IS DISTINCT FROM NEW.label)
  EXECUTE FUNCTION calendar_sync_transition();
CREATE TRIGGER calendar_sync_items AFTER INSERT OR DELETE ON booking_items
  FOR EACH ROW EXECUTE FUNCTION calendar_sync_transition();
