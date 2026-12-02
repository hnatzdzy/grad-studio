import { useEffect, useId, useRef } from 'react';

const CONTROLS = 'a[href], button, input, select, textarea, summary, [tabindex]';

// The controls Tab can reach: not disabled, not hidden, not taken out of the Tab order.
const reachable = (root) =>
  [...root.querySelectorAll(CONTROLS)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      !element.closest('[inert]') &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden',
  );

// showModal() makes the page behind inert, but Chrome still lets Tab step out of the
// dialog into its own address bar. With no further control in the direction of travel,
// Tab goes to the first one and Shift+Tab to the last one. Focus that sits outside the
// dialog (after a click on plain text) comes back the same way. A date or time field
// counts as one control: as the first or last one it is left in a single step.
function keepTabInside(event, dialog) {
  if (event.key !== 'Tab' || event.defaultPrevented || !dialog) return;
  const controls = reachable(dialog);
  const side = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const active = document.activeElement;
  const goesOn =
    dialog.contains(active) &&
    controls.some(
      (control) => control !== active && active.compareDocumentPosition(control) & side,
    );
  if (goesOn) return;
  event.preventDefault();
  (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
}

// A dialog over the page, made with the native <dialog>: focus moves into it and stays
// there, Esc closes it, and focus goes back to `returnFocus` (a ref to the button that
// opened it; some browsers do not focus a button when it is pressed). While `busy` (a
// request is running) it cannot be closed.
export default function Modal({
  title,
  description,
  busy = false,
  returnFocus,
  onClose,
  children,
}) {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const back = returnFocus?.current ?? document.activeElement;
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => back?.focus();
  }, [returnFocus]);

  // On the window, not the dialog: a key pressed while nothing in the dialog has focus
  // does not pass through it.
  useEffect(() => {
    const onKey = (event) => keepTabInside(event, dialog.current);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(event) => busy && event.preventDefault()}
      onClose={onClose}
    >
      <div className="modal-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="button button-secondary" disabled={busy} onClick={onClose}>
          Đóng
        </button>
      </div>
      {description && <p className="modal-description">{description}</p>}
      {children}
    </dialog>
  );
}
