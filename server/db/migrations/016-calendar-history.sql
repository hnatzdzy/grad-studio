-- 014 overwrote the last delivery status on reschedule. Even one attempt
-- could have reached Google before its response was lost. Revision numbers
-- alone cannot distinguish these jobs from unsent first deliveries.
ALTER TABLE calendar_outbox
  ADD COLUMN legacy_unverified boolean NOT NULL DEFAULT false;

UPDATE calendar_outbox SET legacy_unverified = true
WHERE status IN ('pending', 'error') AND NOT remote_seen;
