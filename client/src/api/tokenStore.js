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

export function clearToken() {
  memoryToken = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was stored there.
  }
}
