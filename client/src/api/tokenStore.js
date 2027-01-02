// Keeps the sign-in token in localStorage, which all tabs share, so Đăng xuất in one tab signs
// out the others. Only when storing fails (private window, strict settings) is it kept in the
// memory of this tab.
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
    memoryToken = null;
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

// The browser sends `storage` to the other tabs only, with a null key when everything was cleared.
function onTokenChangedElsewhere(listener) {
  const check = ({ key }) => {
    if (key === KEY || key === null) listener(getToken());
  };
  window.addEventListener('storage', check);
  return () => window.removeEventListener('storage', check);
}

export function onTokenRemovedElsewhere(listener) {
  return onTokenChangedElsewhere((token) => token === null && listener());
}

// Another tab signed in, perhaps with another account: this tab now calls the API with that token.
export function onTokenReplacedElsewhere(listener) {
  return onTokenChangedElsewhere((token) => token !== null && listener());
}

export function clearToken({ byUser = false } = {}) {
  memoryToken = null;
  try {
    // The mark goes first: another tab must never see the token gone without it.
    if (byUser) window.localStorage.setItem(BY_USER_KEY, '1');
  } catch {
    // The mark only chooses the message of the other tabs; the token still has to go.
  }
  try {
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
