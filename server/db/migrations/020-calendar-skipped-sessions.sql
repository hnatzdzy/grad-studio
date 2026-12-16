-- A session that was over before its event reached the Google account connected now is never
-- written into a calendar that does not hold it; the worker records that as 'skipped' (the API
-- reads it as null). A later reschedule or cancellation queues the row again through the trigger
-- of 018, which re-queues every status except 'removed'.
ALTER TABLE calendar_events DROP CONSTRAINT calendar_events_status_check;
ALTER TABLE calendar_events ADD CONSTRAINT calendar_events_status_check
  CHECK (status IN ('pending', 'synced', 'removed', 'error', 'skipped'));
