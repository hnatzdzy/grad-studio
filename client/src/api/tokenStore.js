// Keeps the sign-in token. localStorage can be blocked (private window, strict
// settings), so the token also lives in memory for the current tab.
const KEY = 'gradstudio.token';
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

export function clearToken() {
  memoryToken = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was stored there.
  }
}
