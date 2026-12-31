// The signed-out states of AuthContext, and which of them a refused session leads to.
export const SIGNED_OUT = { status: 'signedOut', user: null, error: null };
// After the user presses Đăng xuất, a guarded screen must not send them to sign-in
// with ?next=<that screen>: the next person to sign in may have another role.
export const SIGNED_OUT_BY_USER = { ...SIGNED_OUT, byUser: true };
// A stored token the server refused (401): the sign-in screen says the session expired.
export const SESSION_EXPIRED = { ...SIGNED_OUT, expired: true };

// The state after a protected call got 401. A visitor who is not signed in has no session to end.
export function refusedState(current) {
  if (current.status === 'signedOut') return current;
  return SESSION_EXPIRED;
}
