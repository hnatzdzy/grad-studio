import { useCallback, useEffect, useState } from 'react';

// Loads one thing for a screen, for <AsyncView>. `loader` must keep the same identity
// between renders (a module function or useCallback), so the screen sends one request
// per thing it loads. reload() is what the Thử lại button calls.
//
// The state remembers which loader produced it. When the loader changes (another
// packageId in the URL, for example), the screen sees 'loading' in that same render,
// never the previous thing's data, and a late answer of the old loader is dropped.
export function useApi(loader) {
  const [state, setState] = useState({ loader, status: 'loading', data: null, error: null });

  const run = useCallback(() => {
    let current = true;
    loader().then(
      (data) => current && setState({ loader, status: 'ready', data, error: null }),
      (error) => current && setState({ loader, status: 'error', data: null, error }),
    );
    return () => {
      current = false;
    };
  }, [loader]);

  useEffect(() => run(), [run]);

  const reload = useCallback(() => {
    setState({ loader, status: 'loading', data: null, error: null });
    run();
  }, [loader, run]);

  if (state.loader !== loader) return { status: 'loading', data: null, error: null, reload };
  return { status: state.status, data: state.data, error: state.error, reload };
}
