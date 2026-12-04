-- People and rooms that can be scheduled, their busy blocks, and the superadmin's settings.
-- Serves availability.md (resources and the clash check) and admin.md (settings); the settings
-- are also read by reminders.md (lead hours, sending window).

-- A person or a room, keyed like the contract: staff:<name> or room:<name>.
CREATE TABLE resources (
  key      text PRIMARY KEY CHECK (key ~ '^(staff|room):[a-z0-9-]+$'),
  name     text NOT NULL,
  user_id  text UNIQUE REFERENCES users (id),
  jobs     text[] NOT NULL DEFAULT '{}' CHECK (jobs <@ ARRAY['makeup', 'shoot', 'edit']),
  position integer NOT NULL UNIQUE,
  -- A staff key belongs to a staff account; a room has none and does no job.
  CHECK ((key LIKE 'staff:%') = (user_id IS NOT NULL)),
  CHECK (key LIKE 'staff:%' OR jobs = '{}')
);

-- Time a person or a room is busy outside any booking (Mai 08:00–12:00 on 24/10/2026).
-- Ranges are half-open [start_at, end_at).
CREATE TABLE busy_blocks (
  id       integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  resource text NOT NULL REFERENCES resources (key),
  start_at timestamptz NOT NULL,
  end_at   timestamptz NOT NULL,
  note     text,
  CHECK (end_at > start_at)
);
CREATE INDEX busy_blocks_resource_idx ON busy_blocks (resource, start_at);

-- One row. opening_hours keeps the shape of admin.md: { weekday, weekend } or seven daily ranges.
CREATE TABLE settings (
  id                   smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  opening_hours        jsonb NOT NULL,
  reminder_lead_hours  integer NOT NULL DEFAULT 24 CHECK (reminder_lead_hours BETWEEN 1 AND 168),
  -- null until saved: the default window 07:00–21:00 applies (reminders.md).
  reminder_send_window jsonb,
  updated_at           timestamptz NOT NULL DEFAULT now(),
  updated_by           text REFERENCES users (id)
);
