import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, login } from '../api/auth.js';
import {
  clearToken,
  getToken,
  onSessionRefused,
  onTokenRemovedElsewhere,
  setToken,
} from '../api/tokenStore.js';
import { refusedState, SIGNED_OUT, SIGNED_OUT_BY_USER } from './sessionState.js';

// The signed-in user and the token live here, and screens read them through useAuth().
// status: 'checking' (a stored token is being checked), 'signedIn', 'signedOut', or
// 'error' (the check failed for another reason than 401: the token is kept and the
// user can press Thử lại).
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState(() =>
    getToken() ? { status: 'checking', user: null, error: null } : SIGNED_OUT,
  );

  const checkSession = useCallback(() => {
    getCurrentUser().then(
      (data) => setState({ status: 'signedIn', user: data.user, error: null }),
      (error) => {
        if (error.status === 401) {
          clearToken();
          setState(refusedState);
        } else {
          setState({ status: 'error', user: null, error });
        }
      },
    );
  }, []);

  useEffect(() => {
    if (getToken()) checkSession();
  }, [checkSession]);

  // Any protected call can be the first to learn that the session has ended: the guarded screen
  // then goes to sign-in and comes back after.
  useEffect(() => onSessionRefused(() => setState(refusedState)), []);

  // The session ended in another tab: this one leaves its screen at once, without waiting for a call.
  useEffect(() => onTokenRemovedElsewhere(() => setState(refusedState)), []);

  const retry = useCallback(() => {
    setState({ status: 'checking', user: null, error: null });
    checkSession();
  }, [checkSession]);

  const acceptSession = useCallback((data) => {
    setToken(data.token);
    setState({ status: 'signedIn', user: data.user, error: null });
    return data.user;
  }, []);

  const signIn = useCallback(
    async (email, password) => acceptSession(await login(email, password)),
    [acceptSession],
  );
  const signOut = useCallback(() => {
    clearToken({ byUser: true });
    setState(SIGNED_OUT_BY_USER);
  }, []);

  // The sign-in screen consumes the logout marker so a later protected link
  // in this same browser session can keep its return path.
  const completeSignOut = useCallback(() => {
    setState((current) => (current.byUser ? SIGNED_OUT : current));
  }, []);

  const value = useMemo(
    () => ({ ...state, acceptSession, signIn, signOut, completeSignOut, retry }),
    [state, acceptSession, signIn, signOut, completeSignOut, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
