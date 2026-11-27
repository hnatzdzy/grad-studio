import { useEffect, useId, useRef } from 'react';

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
