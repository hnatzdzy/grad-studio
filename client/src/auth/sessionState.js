import { clearToken, getToken, wasSignedOutByUser } from '../api/tokenStore.js';

// The signed-out states of AuthContext, and which of them a refused session leads to.
export const SIGNED_OUT = { status: 'signedOut', user: null, error: null };
// After the user presses Đăng xuất, a guarded screen must not send them to sign-in
// with ?next=<that screen>: the next person to sign in may have another role.
export const SIGNED_OUT_BY_USER = { ...SIGNED_OUT, byUser: true };
// A stored token the server refused (401): the sign-in screen says the session expired.
export const SESSION_EXPIRED = { ...SIGNED_OUT, expired: true };

// The state after a protected call got 401. A visitor who is not signed in has no session to end.
// Đăng xuất in another tab removed the token of this tab too: that is not an expired session.
export function refusedState(current) {
  if (current.status === 'signedOut') return current;
  return wasSignedOutByUser() ? SIGNED_OUT_BY_USER : SESSION_EXPIRED;
}

// Asks the server who the stored token belongs to, and gives the change of state that follows. The
// token can change before the answer comes: an answer about an older token decides nothing.
export async function checkedState(getUser) {
  const token = getToken();
  let checked;
  try {
    const { user } = await getUser();
    checked = { status: 'signedIn', user, error: null };
  } catch (error) {
    if (error.status === 401 && getToken() === token) clearToken();
    checked = { status: 'error', user: null, error };
  }
  const now = getToken();
  if (now === null) return refusedState;
  return (current) => (now === token ? checked : current);
}
