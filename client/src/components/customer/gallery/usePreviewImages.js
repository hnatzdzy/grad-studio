import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { fetchPreview } from '../../../api/gallery.js';

// The private preview bytes of one booking in one session, as object URLs for the views
// ({ [photoId]: { status: 'loading' | 'ready' | 'error', src } }).
// - `scope` names the session and the booking. Each photo is fetched once per scope, when
//   a frame asks for it (need), and reused afterwards: ticking photos, saving or reloading
//   the gallery does not fetch again. retry(id) drops that photo's URL and fetches it anew.
// - A new scope (another booking, another sign-in) or leaving the page aborts every request
//   of the old scope and revokes every object URL it made. An answer of an old scope, or of
//   a request that was replaced by a retry, is dropped and its URL is never created.
const NONE = {};

export function usePreviewImages(scope) {
  const [shown, setShown] = useState({ scope: null, map: NONE });
  // The scope that is live now and its entries: photoId -> { status, src, controller }.
  const live = useRef(null);

  // A layout effect, so the store exists before the frames' own effects ask for photos.
  useLayoutEffect(() => {
    const store = { scope, entries: new Map() };
    live.current = store;
    return () => {
      for (const entry of store.entries.values()) {
        entry.controller?.abort();
        if (entry.src) URL.revokeObjectURL(entry.src);
      }
      store.entries.clear();
      if (live.current === store) live.current = null;
      // Forget what this visit showed: coming back to the same booking starts afresh.
      setShown((current) => (current.scope === store.scope ? { scope: null, map: NONE } : current));
    };
  }, [scope]);

  const show = useCallback((store, id, image) => {
    setShown((current) => {
      if (live.current !== store) return current;
      const base = current.scope === store.scope ? current.map : NONE;
      return { scope: store.scope, map: { ...base, [id]: image } };
    });
  }, []);

  const start = useCallback(
    (store, id) => {
      const controller = new AbortController();
      const entry = { status: 'loading', src: null, controller };
      store.entries.set(id, entry);
      show(store, id, { status: 'loading', src: null });
      fetchPreview(id, controller.signal).then(
        (blob) => {
          if (live.current !== store || store.entries.get(id) !== entry) return;
          entry.src = URL.createObjectURL(blob);
          entry.status = 'ready';
          entry.controller = null;
          show(store, id, { status: 'ready', src: entry.src });
        },
        (error) => {
          if (error?.name === 'AbortError') return;
          if (live.current !== store || store.entries.get(id) !== entry) return;
          entry.status = 'error';
          entry.controller = null;
          show(store, id, { status: 'error', src: null });
        },
      );
    },
    [show],
  );

  const need = useCallback(
    (id) => {
      const store = live.current;
      if (!store || store.entries.has(id)) return;
      start(store, id);
    },
    [start],
  );

  const retry = useCallback(
    (id) => {
      const store = live.current;
      if (!store) return;
      const old = store.entries.get(id);
      if (old?.status === 'loading') return;
      if (old?.src) URL.revokeObjectURL(old.src);
      start(store, id);
    },
    [start],
  );

  return { images: shown.scope === scope ? shown.map : NONE, need, retry };
}
