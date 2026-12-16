-- Keep the binding so that a new consent for the same calendar can resume jobs.
ALTER TABLE calendar_connection ADD COLUMN reconnect_required boolean NOT NULL DEFAULT false;
ALTER TABLE calendar_outbox
  ADD COLUMN remote_seen boolean NOT NULL DEFAULT false,
  ADD COLUMN needs_attention boolean NOT NULL DEFAULT false;

-- Existing confirmations must never be re-created after external removal.
UPDATE calendar_outbox SET remote_seen = true WHERE status = 'sent';
