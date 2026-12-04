-- The public catalogue: services, packages, extras, sample photos, reviews.
-- Serves catalogue.md; proposals and bookings snapshot a package (conversations-admin.md,
-- bookings-admin.md).

CREATE TABLE services (
  id          text PRIMARY KEY CHECK (id ~ '^svc-[a-z0-9-]+$'),
  name        text NOT NULL,
  description text NOT NULL,
  cover_url   text NOT NULL,
  cover_alt   text NOT NULL CHECK (cover_alt <> ''),
  position    integer NOT NULL UNIQUE
);

CREATE TABLE packages (
  id               text PRIMARY KEY CHECK (id ~ '^pkg-[a-z0-9-]+$'),
  service_id       text NOT NULL REFERENCES services (id),
  name             text NOT NULL,
  shoot_type       text NOT NULL,
  pricing          text NOT NULL CHECK (pricing IN ('fixed', 'perPerson')),
  price            integer NOT NULL CHECK (price > 0),
  headcount_min    integer,
  headcount_max    integer,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  edited_photos    integer NOT NULL CHECK (edited_photos > 0),
  includes_makeup  boolean NOT NULL,
  description      text NOT NULL,
  highlights       text[] NOT NULL DEFAULT '{}',
  cover_url        text NOT NULL,
  cover_alt        text NOT NULL CHECK (cover_alt <> ''),
  position         integer NOT NULL UNIQUE,
  CHECK (
    (pricing = 'fixed' AND headcount_min IS NULL AND headcount_max IS NULL)
    OR (pricing = 'perPerson' AND headcount_min >= 1 AND headcount_max >= headcount_min)
  )
);

CREATE TABLE extras (
  name        text PRIMARY KEY,
  description text NOT NULL,
  position    integer NOT NULL UNIQUE
);

-- The extras shown with a package (a display list, not a limit on a request).
CREATE TABLE package_extras (
  package_id text NOT NULL REFERENCES packages (id) ON DELETE CASCADE,
  extra_name text NOT NULL REFERENCES extras (name),
  position   integer NOT NULL,
  PRIMARY KEY (package_id, extra_name),
  UNIQUE (package_id, position)
);

CREATE TABLE package_samples (
  package_id text NOT NULL REFERENCES packages (id) ON DELETE CASCADE,
  position   integer NOT NULL,
  url        text NOT NULL,
  alt        text NOT NULL CHECK (alt <> ''),
  PRIMARY KEY (package_id, position)
);

CREATE TABLE reviews (
  id          text PRIMARY KEY,
  service_id  text NOT NULL REFERENCES services (id),
  author_name text NOT NULL,
  text        text NOT NULL,
  position    integer NOT NULL UNIQUE
);
