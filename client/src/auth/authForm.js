export function emailError(email) {
  if (!email.trim()) return 'Nhập e-mail.';
  if (email.trim().length > 254) return 'E-mail tối đa 254 ký tự.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'E-mail không đúng định dạng.';
  return '';
}

// Normalize through the URL parser: disallow other sites, backslashes and auth loops.
export function safeNext(value) {
  if (
    !value?.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    [...value].some((character) => character.charCodeAt(0) < 32)
  )
    return null;
  try {
    const target = new URL(value, window.location.origin);
    if (target.origin !== window.location.origin || /^\/dang-(nhap|ky)(\/|$)/.test(target.pathname))
      return null;
    return target.pathname + target.search + target.hash;
  } catch {
    return null;
  }
}

export function authLink(path, next) {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

export function focusFirstError(form, fields) {
  [...form.elements].find((field) => fields[field.name])?.focus();
}
