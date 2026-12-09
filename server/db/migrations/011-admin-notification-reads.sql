CREATE TABLE admin_notification_reads (
  admin_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notification_id text NOT NULL,
  read_at timestamptz NOT NULL,
  PRIMARY KEY (admin_id, notification_id)
);
