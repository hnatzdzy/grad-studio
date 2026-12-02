import { useEffect, useRef, useState } from 'react';
import { changeable, rescheduleLock } from './bookingChange.js';

// Đổi lịch and Hủy lịch in the head of A3, only while the booking can still change.
// Below 48rem the two buttons open from Thao tác khác, as in the prototype.
export default function BookingActions({ booking, onOpen }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  if (!changeable(booking)) return null;
  const lock = rescheduleLock(booking);

  // Focus returns to the pressed button, or to Thao tác khác when that button closes
  // with the menu.
  function choose(kind, button) {
    const opener = toggle.current?.getClientRects().length ? toggle.current : button;
    setOpen(false);
    onOpen(kind, opener);
  }

  return (
    <div
      className="a4-actions"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(false);
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="button button-secondary a4-more"
        aria-expanded={open}
        aria-controls="a4-action-list"
        onClick={() => setOpen(!open)}
      >
        Thao tác khác
      </button>
      <div id="a4-action-list" className="a4-action-list" data-open={open || undefined}>
        <button
          type="button"
          className="button button-secondary"
          disabled={!!lock}
          aria-describedby={lock ? 'a4-reschedule-lock' : undefined}
          onClick={(e) => choose('reschedule', e.currentTarget)}
        >
          Đổi lịch
        </button>
        <button
          type="button"
          className="button button-secondary a4-danger-outline"
          onClick={(e) => choose('cancel', e.currentTarget)}
        >
          Hủy lịch
        </button>
        {lock && (
          <p className="a4-reason" id="a4-reschedule-lock">
            {lock}
          </p>
        )}
      </div>
    </div>
  );
}
