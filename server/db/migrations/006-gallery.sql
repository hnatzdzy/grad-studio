-- Preview photos, the customer's choice, and the editing of the chosen photos.
-- Serves gallery.md (previews, selection, Nhận ảnh) and staff-jobs.md (upload, editing).

-- The file is stored under UPLOAD_DIR with the name the server made up (file_name), never the
-- name the client sent.
CREATE TABLE previews (
  id           text PRIMARY KEY CHECK (id ~ '^ph-GS-[0-9]{4,}-[0-9]{3}$'),
  booking_code text NOT NULL REFERENCES bookings (code) ON DELETE CASCADE,
  number       integer NOT NULL CHECK (number BETWEEN 1 AND 999),
  file_name    text NOT NULL UNIQUE,
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png')),
  size_bytes   integer NOT NULL CHECK (size_bytes > 0),
  uploaded_by  text REFERENCES users (id),
  uploaded_at  timestamptz NOT NULL,
  UNIQUE (booking_code, number)
);

-- The saved choice of a booking; locked is derived (the remainder is paid, PO 9).
CREATE TABLE photo_selections (
  booking_code text PRIMARY KEY REFERENCES bookings (code) ON DELETE CASCADE,
  saved_at     timestamptz NOT NULL,
  version      integer NOT NULL DEFAULT 1 CHECK (version > 0)
);

-- The chosen photos in the saved order, with the customer's note and the editing status.
CREATE TABLE selection_photos (
  booking_code text NOT NULL REFERENCES photo_selections (booking_code) ON DELETE CASCADE,
  photo_id     text NOT NULL REFERENCES previews (id),
  position     integer NOT NULL CHECK (position >= 0),
  note         text,
  edit_status  text NOT NULL DEFAULT 'Chưa chỉnh' CHECK (edit_status IN ('Chưa chỉnh', 'Đang chỉnh', 'Đã xong')),
  PRIMARY KEY (booking_code, photo_id),
  UNIQUE (booking_code, position)
);

-- The editor's record for a booking: due date, report, hand-off link (staff-jobs.md).
CREATE TABLE editing_records (
  booking_code text PRIMARY KEY REFERENCES bookings (code) ON DELETE CASCADE,
  due_date     date,
  reported_at  timestamptz,
  reported_by  text REFERENCES users (id),
  handoff_url  text CHECK (handoff_url ~ '^https://'),
  handoff_at   timestamptz,
  handoff_by   text REFERENCES users (id)
);
