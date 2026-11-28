import { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router';

// The message box under a thread (export: the form at the bottom of ChatPage.tsx).
// - One line that grows with the text up to about six lines, then scrolls inside.
// - Enter sends, Shift+Enter adds a line. While an input method is composing (Vietnamese
//   Telex/VNI, which commits on Enter) Enter is left to it and nothing is sent.
// - The label is visually hidden, as in the export (sr-only), and stays a real <label> of
//   the box. Hằng's decision of 28/11/2026 for this chat box only, in place of the visible
//   label of AGENTS.md §5; other forms keep visible labels. The placeholder is the export's.
// - Checks what the contract requires before sending: text trimmed, 1 to 2000 characters.
//   After the first try the message follows each change; a 400's text message shows under
//   the box, any other failure above it. Both are tied to the box with aria-describedby.
// - The draft belongs to the page (value, onChange), so it survives a failure, a thread
//   switch and Back; the page clears only the part that was sent, once the server took it.
// - onSend(raw) resolves when the server answered, rejects with the ApiError, or resolves
//   to null when another action of the thread is still out (nothing was sent). `pending`
//   disables the button while any action of the thread runs; the box stays editable.
// - `footer`: the row under the box (the request link of the export), next to the hint.
export const TEXT_MAX = 2000;
const MAX_HEIGHT_REM = 10.5;

// The "+ Gửi yêu cầu đặt lịch" link under the box. A router Link to `to`; while a pointer
// (mouse, pen or touch) presses it, it carries is-pressed, because touch browsers delay or
// skip :active on a tap. The class goes on pointer up, cancel or leave, so nothing stays
// pressed after a tap, a scroll or Back. Its look is in customer.css (.cu-composer-foot).
export function RequestLink({ to }) {
  const [pressed, setPressed] = useState(false);
  const release = () => setPressed(false);
  return (
    <Link
      to={to}
      className={`cu-text-link${pressed ? ' is-pressed' : ''}`}
      onPointerDown={() => setPressed(true)}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      <span aria-hidden="true">+</span> Gửi yêu cầu đặt lịch
    </Link>
  );
}

function check(value) {
  const text = value.trim();
  if (!text) return 'Nhập nội dung tin nhắn.';
  if (text.length > TEXT_MAX) return `Tin nhắn tối đa ${TEXT_MAX} ký tự.`;
  return '';
}

export default function Composer({
  id,
  label = 'Tin nhắn cho studio',
  value,
  onChange,
  onSend,
  pending,
  inputRef,
  footer = null,
}) {
  const [tried, setTried] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const sending = pending === 'send';

  // Grow with the text. Measured before paint, so the box never flashes at another height.
  useLayoutEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const max = MAX_HEIGHT_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
    el.style.height = 'auto';
    const border = el.offsetHeight - el.clientHeight;
    const wanted = el.scrollHeight + border;
    el.style.height = `${Math.min(wanted, max)}px`;
    el.style.overflowY = wanted > max ? 'auto' : 'hidden';
  }, [value, id]);

  function handleChange(event) {
    const next = event.target.value;
    onChange(next);
    setFormError('');
    if (tried) setFieldError(check(next));
  }

  async function submit() {
    if (pending) return;
    setTried(true);
    setFormError('');
    const error = check(value);
    setFieldError(error);
    if (error) {
      inputRef?.current?.focus();
      return;
    }
    try {
      const answer = await onSend(value);
      if (answer) setTried(false);
    } catch (failure) {
      const textError = failure.fields?.text;
      setFieldError(textError ?? '');
      const others = Object.entries(failure.fields ?? {}).filter(([key]) => key !== 'text');
      setFormError(
        textError && !others.length ? '' : (others[0]?.[1] ?? failure.message ?? 'Chưa gửi được.'),
      );
      inputRef?.current?.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    // keyCode 229: the key went to an input method (some browsers end composition first).
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    submit();
  }

  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const formErrorId = `${id}-form-error`;
  const describedBy = [hintId, fieldError ? errorId : null, formError ? formErrorId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <form
      className="cu-composer"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label htmlFor={id} className="cu-visually-hidden">
        {label}
      </label>
      {formError && (
        <p id={formErrorId} className="form-error cu-form-error" role="alert">
          {formError}
        </p>
      )}
      <div className="cu-composer-row">
        <textarea
          ref={inputRef}
          id={id}
          name="text"
          rows={1}
          value={value}
          placeholder="Nhắn cho studio…"
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          aria-invalid={fieldError ? 'true' : undefined}
          aria-describedby={describedBy}
        />
        <button type="submit" className="cu-button" disabled={Boolean(pending)}>
          {sending ? 'Đang gửi…' : 'Gửi'}
        </button>
      </div>
      {fieldError && (
        <p id={errorId} className="field-error cu-field-error">
          {fieldError}
        </p>
      )}
      <div className="cu-composer-foot">
        {footer ?? <span />}
        <p id={hintId} className="cu-composer-hint">
          Enter để gửi, Shift + Enter để xuống dòng.
        </p>
      </div>
    </form>
  );
}
