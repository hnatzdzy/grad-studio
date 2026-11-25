import { useCallback, useEffect, useState } from 'react';

// Loads one thing for a screen, for <AsyncView>. `loader` must keep the same identity
// between renders (a module function or useCallback), so the screen sends one request
// per thing it loads. reload() is what the Thử lại button calls.
export function useApi(loader) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const run = useCallback(() => {
    let current = true;
    loader().then(
      (data) => current && setState({ status: 'ready', data, error: null }),
      (error) => current && setState({ status: 'error', data: null, error }),
    );
    return () => {
      current = false;
    };
  }, [loader]);

  useEffect(() => run(), [run]);

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, status: 'loading', error: null }));
    run();
  }, [run]);

  return { ...state, reload };
}
