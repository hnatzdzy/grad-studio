// Chromium may hand the final Tab stop of a native modal to browser chrome.
// Loop at its boundaries while leaving normal Tab order (and non-modal panels) alone.
export function keepDialogTabFocus(event) {
  const dialog = event.currentTarget;
  if (event.key !== 'Tab' || event.defaultPrevented || !dialog.matches(':modal')) return;

  const controls = [
    ...dialog.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]'),
  ].filter(
    (control) =>
      control.tabIndex >= 0 &&
      !control.matches(':disabled') &&
      !control.closest('[inert]') &&
      control.getClientRects().length > 0 &&
      getComputedStyle(control).visibility === 'visible',
  );
  const first = controls[0];
  const last = controls.at(-1);
  const boundary = event.shiftKey ? first : last;
  if (!boundary || boundary !== dialog.ownerDocument.activeElement) return;

  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}
