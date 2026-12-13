-- B5 reviews are separate from the catalogue's legacy editorial quotes.
CREATE TABLE booking_reviews (
  id text PRIMARY KEY,
  booking_code text NOT NULL UNIQUE REFERENCES bookings(code) ON DELETE CASCADE,
  customer_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id text NOT NULL REFERENCES services(id),
  author_name text NOT NULL CHECK (btrim(author_name) <> ''),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 1000 AND btrim(text) <> ''),
  created_at timestamptz NOT NULL
);

CREATE INDEX booking_reviews_public_order ON booking_reviews(created_at DESC, id ASC);
CREATE INDEX booking_reviews_service_order ON booking_reviews(service_id, created_at DESC, id ASC);
