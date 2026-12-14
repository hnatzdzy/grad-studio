-- Password accounts keep their existing credentials and no Google link.
ALTER TABLE users ADD COLUMN google_subject text UNIQUE
  CHECK (google_subject IS NULL OR (role='customer' AND length(google_subject) BETWEEN 1 AND 255));

-- Store neither the browser secret nor a Google credential.
CREATE TABLE google_login_challenges (
  nonce text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE INDEX google_login_expiry ON google_login_challenges(expires_at);
