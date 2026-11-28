import { useState } from 'react';

// The message box of the chat (export: the form under the thread in ChatPage.tsx).
// - Checks what the contract requires before sending: text trimmed, 1 to 2000 characters.
//   After the first try the message follows each change; a 400's text message shows here,
//   any other failure above the box. Both are tied to the box with aria-describedby.
// - The draft belongs to the page (value, onChange), so it survives a thread switch and
//   Back; the page clears only the part that was sent, and only after the server took it.
// - onSend(raw) resolves when the server answered, rejects with the ApiError, or resolves
//   to null when another action of the same thread is still out (nothing was sent).
//   `pending` disables the button while any action of the thread runs; the box stays
//   editable, so what is typed meanwhile is kept.
export const TEXT_MAX = 2000;

function check(value) {
  const text = value.trim();
  if (!text) return 'Nhập nội dung tin nhắn.';
  if (text.length > TEXT_MAX) return `Tin nhắn tối đa ${TEXT_MAX} ký tự.`;
  return '';
}

export default function Composer({
  id,
  label,
  hint,
  value,
  onChange,
  onSend,
  pending,
  inputRef,
  submitLabel = 'Gửi',
}) {
  const [tried, setTried] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const sending = pending === 'send';

  function handleChange(event) {
    const next = event.target.value;
    onChange(next);
    setFormError('');
    if (tried) setFieldError(check(next));
  }

  async function handleSubmit(event) {
    event.preventDefault();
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

  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const formErrorId = `${id}-form-error`;
  const describedBy = [
    hint ? hintId : null,
    fieldError ? errorId : null,
    formError ? formErrorId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <form className="cu-composer" noValidate onSubmit={handleSubmit}>
      <label htmlFor={id} className="cu-composer-label">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="cu-hint">
          {hint}
        </p>
      )}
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
          rows={3}
          value={value}
          onChange={handleChange}
          aria-invalid={fieldError ? 'true' : undefined}
          aria-describedby={describedBy || undefined}
        />
        <button type="submit" className="cu-button" disabled={Boolean(pending)}>
          {sending ? 'Đang gửi…' : submitLabel}
        </button>
      </div>
      {fieldError && (
        <p id={errorId} className="field-error cu-field-error">
          {fieldError}
        </p>
      )}
    </form>
  );
}
