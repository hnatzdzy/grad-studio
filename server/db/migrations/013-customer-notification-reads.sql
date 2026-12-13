CREATE TABLE customer_notification_reads (
  customer_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reminder_id text NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL,
  PRIMARY KEY (customer_id, reminder_id)
);
