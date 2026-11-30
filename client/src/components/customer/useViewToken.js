import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '../../auth/useAuth.js';

// Ties the answer of a request to the view and the session it was sent from.
// capture() is called when the request starts; isCurrent(token) after it answered.
// - The view: a new object for every mount and every change of `key` (the router's
//   location.key), dropped when the page unmounts. A token is never valid again once the
//   view changed, also when Back returns to the same URL: it is not a boolean that a later
//   mount or effect could turn back on.
// - The session: the user object of the auth context. Each sign-in (also of the same
//   person) gives a new object, so an answer of an earlier session never acts in a later one.
export function useViewToken(key) {
  const { user } = useAuth();
  const view = useRef(null);
  const session = useRef(user);

  useEffect(() => {
    session.current = user;
  }, [user]);

  useEffect(() => {
    const token = {};
    view.current = token;
    return () => {
      if (view.current === token) view.current = null;
    };
  }, [key]);

  const capture = useCallback(() => ({ view: view.current, user: session.current }), []);
  const isCurrent = useCallback(
    (token) => token.view !== null && view.current === token.view && session.current === token.user,
    [],
  );
  return { capture, isCurrent };
}
