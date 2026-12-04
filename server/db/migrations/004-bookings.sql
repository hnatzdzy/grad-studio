-- Bookings, their milestones, the staff chosen for them and the jobs of the staff.
-- Serves bookings-admin.md, bookings-customer.md, staff-jobs.md; the clash check (availability.md)
-- reads the milestones of bookings in 'Đã đặt lịch'.

CREATE TABLE bookings (
  code            text PRIMARY KEY CHECK (code ~ '^GS-[0-9]{4,}$'),
  conversation_id text NOT NULL UNIQUE REFERENCES conversations (id),
  proposal_id     text NOT NULL UNIQUE REFERENCES proposals (id),
  customer_id     text NOT NULL REFERENCES users (id),
  created_by      text NOT NULL REFERENCES users (id),
  -- Snapshot of the agreed proposal: never repriced from today's catalogue.
  package_id      text NOT NULL REFERENCES packages (id),
  package_name    text NOT NULL,
  shoot_type      text NOT NULL,
  price           integer NOT NULL CHECK (price > 0),
  deposit         integer NOT NULL CHECK (deposit > 0),
  remaining       integer NOT NULL CHECK (remaining >= 0),
  edited_photos   integer NOT NULL CHECK (edited_photos > 0),
  extras          text[] NOT NULL DEFAULT '{}',
  headcount       integer CHECK (headcount BETWEEN 1 AND 100),
  makeup_required boolean NOT NULL,
  status          text NOT NULL CHECK (status IN ('Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy')),
  final_link      text CHECK (final_link ~ '^https://'),
  created_at      timestamptz NOT NULL DEFAULT now(),
  booked_at       timestamptz,
  completed_at    timestamptz,
  cancelled_at    timestamptz,
  CHECK (deposit + remaining = price),
  CHECK ((status = 'Đã hủy') = (cancelled_at IS NOT NULL)),
  CHECK ((status = 'Hoàn thành') = (completed_at IS NOT NULL))
);
CREATE INDEX bookings_customer_idx ON bookings (customer_id);

-- GS-1025 is the first code the API gives (the seed holds GS-1020 to GS-1024).
CREATE SEQUENCE booking_number_seq START 1025;

-- The milestones of a booking, in order: make-up 13:00–14:00, shoot 14:00–16:00. Half-open.
CREATE TABLE booking_items (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_code text NOT NULL REFERENCES bookings (code) ON DELETE CASCADE,
  position     integer NOT NULL CHECK (position >= 0),
  label        text NOT NULL CHECK (length(label) BETWEEN 1 AND 100),
  start_at     timestamptz NOT NULL,
  end_at       timestamptz NOT NULL,
  UNIQUE (booking_code, position),
  CHECK (end_at > start_at)
);

CREATE TABLE booking_item_resources (
  item_id  integer NOT NULL REFERENCES booking_items (id) ON DELETE CASCADE,
  resource text NOT NULL REFERENCES resources (key),
  PRIMARY KEY (item_id, resource)
);
CREATE INDEX booking_item_resources_resource_idx ON booking_item_resources (resource);

-- The staff chosen when the booking is created ({ makeup?, shoot, edit }).
CREATE TABLE booking_assignments (
  booking_code text NOT NULL REFERENCES bookings (code) ON DELETE CASCADE,
  job_type     text NOT NULL CHECK (job_type IN ('makeup', 'shoot', 'edit')),
  user_id      text NOT NULL REFERENCES users (id),
  PRIMARY KEY (booking_code, job_type)
);

-- One job per assignment, created when the booking becomes 'Đã đặt lịch'.
CREATE TABLE jobs (
  id           text PRIMARY KEY CHECK (id ~ '^job-GS-[0-9]{4,}-(makeup|shoot|edit)$'),
  booking_code text NOT NULL REFERENCES bookings (code) ON DELETE CASCADE,
  type         text NOT NULL CHECK (type IN ('makeup', 'shoot', 'edit')),
  user_id      text NOT NULL REFERENCES users (id),
  status       text NOT NULL DEFAULT 'Chưa bắt đầu' CHECK (status IN ('Chưa bắt đầu', 'Đang làm', 'Hoàn thành')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_code, type)
);
CREATE INDEX jobs_user_idx ON jobs (user_id);
