-- Accounts of every role: customers, staff, Admins, the superadmin.
-- Serves auth.md (sign-in, register, me) and admin.md (Admin accounts).

CREATE TABLE users (
  id            text PRIMARY KEY CHECK (id ~ '^u-[a-z0-9-]+$'),
  email         text NOT NULL CHECK (email = lower(email) AND length(email) <= 254),
  password_hash text NOT NULL CHECK (password_hash ~ '^\$2[aby]\$'),
  name          text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  phone         text CHECK (phone ~ '^0[0-9]{9}$'),
  role          text NOT NULL CHECK (role IN ('customer', 'staff', 'admin', 'superadmin')),
  status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked')),
  job_title     text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

-- One account per e-mail, whatever the case (the column is stored lower case).
CREATE UNIQUE INDEX users_email_key ON users (email);

-- Ids for accounts created through the API: u-<n>.
CREATE SEQUENCE user_number_seq START 1;
