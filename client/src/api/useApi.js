import { useCallback, useEffect, useRef, useState } from 'react';

// Loads one thing for a screen, for <AsyncView>. `loader` must keep the same identity
// between renders (a module function or useCallback), so the screen sends one request
// per thing it loads. reload() is what the Thử lại button calls.
//
// Only the latest request may write the state. Each request gets its own ticket and
// `latest` holds the ticket of the one in flight: a new request (the first load, Thử lại,
// another loader) replaces it, and leaving the screen or changing the loader clears it,
// so an older answer that arrives late is dropped instead of overwriting the screen.
// The state also remembers which loader produced it: when the loader changes (another
// packageId in the URL, for example), the screen sees 'loading' in that same render.
export function useApi(loader) {
  const [state, setState] = useState({ loader, status: 'loading', data: null, error: null });
  const latest = useRef(null);

  const run = useCallback(() => {
    const ticket = {};
    latest.current = ticket;
    loader().then(
      (data) => {
        if (latest.current === ticket) setState({ loader, status: 'ready', data, error: null });
      },
      (error) => {
        if (latest.current === ticket) setState({ loader, status: 'error', data: null, error });
      },
    );
  }, [loader]);

  useEffect(() => {
    run();
    return () => {
      latest.current = null;
    };
  }, [run]);

  const reload = useCallback(() => {
    setState({ loader, status: 'loading', data: null, error: null });
    run();
  }, [loader, run]);

  if (state.loader !== loader) return { status: 'loading', data: null, error: null, reload };
  return { status: state.status, data: state.data, error: state.error, reload };
}
