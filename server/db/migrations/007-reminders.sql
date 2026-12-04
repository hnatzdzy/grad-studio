-- Reminders of a booking, shown in the customer's account and sent by e-mail (R4, R9).
-- Serves reminders.md; npm run reminders (Yến, R9) sends the due ones.

CREATE TABLE reminders (
  id              text PRIMARY KEY CHECK (id ~ '^rem-[a-z0-9-]+$'),
  booking_code    text NOT NULL REFERENCES bookings (code) ON DELETE CASCADE,
  -- In words, as the contract shows it: "Trang điểm 13:00 ngày 24/10/2026".
  milestone       text NOT NULL,
  milestone_at    timestamptz NOT NULL,
  send_at         timestamptz NOT NULL,
  channels        text[] NOT NULL DEFAULT ARRAY['email', 'account']
    CHECK (channels <@ ARRAY['email', 'account'] AND channels <> '{}'),
  email_status    text NOT NULL DEFAULT 'Chưa gửi' CHECK (email_status IN ('Chưa gửi', 'Đã gửi', 'Gửi lỗi')),
  sent_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  -- Set when a change of time replaces a reminder that was not sent yet (PO 30); it is then
  -- neither sent nor listed.
  replaced_at     timestamptz,
  CHECK (send_at <= milestone_at),
  CHECK ((email_status = 'Đã gửi') = (sent_at IS NOT NULL))
);

-- At most one reminder per booking still waiting to be sent. A sent one stays listed; a change of
-- time then adds a new one (PO 30).
CREATE UNIQUE INDEX reminders_unsent_key ON reminders (booking_code)
  WHERE replaced_at IS NULL AND email_status = 'Chưa gửi';

CREATE SEQUENCE reminder_number_seq START 1;
