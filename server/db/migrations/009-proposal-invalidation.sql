-- PO36: invalidate the current proposal without erasing its snapshot or answer history.
ALTER TABLE proposals DROP CONSTRAINT proposals_status_check;
ALTER TABLE proposals ADD CONSTRAINT proposals_status_check
  CHECK (status IN ('pending', 'accepted', 'declined', 'invalidated'));

ALTER TABLE proposals ADD COLUMN invalidated_at timestamptz;
ALTER TABLE proposals ADD COLUMN invalidation_reason text;
ALTER TABLE proposals ADD CONSTRAINT proposals_invalidation_check CHECK (
  (status = 'invalidated' AND invalidated_at IS NOT NULL AND invalidation_reason IS NOT NULL
    AND invalidation_reason = 'Khách đã gửi yêu cầu đổi giờ')
  OR
  (status <> 'invalidated' AND invalidated_at IS NULL AND invalidation_reason IS NULL)
);
