// Keeps the sign-in token. localStorage can be blocked (private window, strict
// settings), so the token also lives in memory for the current tab.
const KEY = 'gradstudio.token';
// Kept from Đăng xuất to the next sign-in, so another tab can tell it from an expired session.
const BY_USER_KEY = 'gradstudio.signedOutByUser';
let memoryToken = null;

export function getToken() {
  try {
    return window.localStorage.getItem(KEY) ?? memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setToken(token) {
  memoryToken = token;
  try {
    window.localStorage.setItem(KEY, token);
    window.localStorage.removeItem(BY_USER_KEY);
  } catch {
    // Storage blocked: the token stays in memory until the tab closes.
  }
}

// AuthProvider listens here for a session the server no longer accepts.
const refusedListeners = new Set();

export function onSessionRefused(listener) {
  refusedListeners.add(listener);
  return () => refusedListeners.delete(listener);
}

// A protected call sent `token` (null when there was none) and got 401. A late answer for an older
// token, after a new sign-in, changes nothing; of several refused calls only the first ends the
// session. No token at all means that another tab removed it: this tab's session has ended too.
export function refuseToken(token) {
  if (token !== getToken()) return;
  clearToken();
  refusedListeners.forEach((listener) => listener());
}

export function clearToken({ byUser = false } = {}) {
  memoryToken = null;
  try {
    // The mark goes first: another tab must never see the token gone without it.
    if (byUser) window.localStorage.setItem(BY_USER_KEY, '1');
    window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was stored there.
  }
}

export function wasSignedOutByUser() {
  try {
    return window.localStorage.getItem(BY_USER_KEY) !== null;
  } catch {
    return false;
  }
}
