// A name for "this sign-in, this booking", for the F9 containers. The auth context gives a
// new user object at every sign-in (also of the same person), so its number changes then,
// and every request, draft and preview URL of the earlier sign-in is dropped.
const numbers = new WeakMap();
let next = 1;

export function galleryScope(user, code) {
  if (!user) return `none|${code}`;
  if (!numbers.has(user)) numbers.set(user, next++);
  return `${numbers.get(user)}|${code}`;
}
