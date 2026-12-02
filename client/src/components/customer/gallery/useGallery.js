import { useCallback, useEffect, useRef, useState } from 'react';
import { getGallery, receivePhotos, saveSelection } from '../../../api/gallery.js';
import { isDirty, lockReason, previewIndex, sortByPreview } from './galleryModel.js';
import { notesChanged, notesFor } from './selectionNotes.js';

// The state behind K11 and K12 for one booking in one session (`scope`): the gallery as
// the server last answered it, the customer's draft next to the saved choice, and the
// save and Nhận ảnh requests. Every answer belongs to the scope it was sent in: another
// booking in the URL, another sign-in or leaving the page aborts the requests and drops
// any answer that still arrives, so one booking's data never shows on another.
//
// - The draft starts as the saved choice. A save sends the whole draft (PUT replaces the
//   choice) and, on 200, the screen shows the gallery of that answer; on an error the
//   draft stays as it was and the error is shown. One save at a time.
// - A new gallery from a reload (Thử lại, or the refresh after a 409) never drops an
//   unsaved draft silently: it stays if the choice can still be changed, with a notice if
//   the saved choice changed meanwhile; if the server now says the choice is locked or
//   read-only, the draft is replaced by the saved choice and a notice says why.
// - Nhận ảnh changes the status only from the server's 200 answer.

const IDLE = { status: 'idle', error: null };

const initial = (scope) => ({
  scope,
  status: 'loading',
  gallery: null,
  error: null,
  draft: null,
  saved: [],
  draftNotes: {},
  savedNotes: {},
  notice: null,
  save: IDLE,
  receive: IDLE,
});

// The state after a gallery answer. `source` is 'load' (first load, reload, refresh),
// 'save' (the answer of the draft just sent) or 'receive'.
function withGallery(prev, gallery, source) {
  const index = previewIndex(gallery);
  const saved = sortByPreview(gallery.selection?.photoIds ?? [], index);
  let draft = saved;
  const savedNotes = gallery.selection?.notes ?? {};
  let draftNotes = savedNotes;
  let notice = null;
  let saveState = prev.save;
  const unsaved =
    prev.draft !== null &&
    source !== 'save' &&
    (isDirty(prev.draft, prev.saved) || notesChanged(prev.draft, prev.draftNotes, prev.savedNotes));
  if (unsaved) {
    const reason = lockReason(gallery);
    if (reason) {
      notice = `${reason} Các thay đổi chưa lưu không được giữ, màn hình hiện lựa chọn đã lưu.`;
      // The notice explains the refused save; its error would repeat the same sentence.
      if (saveState.status === 'error') saveState = IDLE;
    } else {
      // Previews are never deleted; an answer with no previews (mock empty mode) keeps all.
      const kept = index.size > 0 ? prev.draft.filter((id) => index.has(id)) : prev.draft;
      draft = sortByPreview(kept, index);
      draftNotes = notesFor(draft, prev.draftNotes);
      if (isDirty(prev.saved, saved) || notesChanged(saved, prev.savedNotes, savedNotes)) {
        notice =
          'Lựa chọn đã lưu vừa thay đổi. Màn hình vẫn giữ các ảnh bạn đang chọn, chưa được lưu.';
      }
    }
  }
  return {
    ...prev,
    status: 'ready',
    gallery,
    error: null,
    draft,
    saved,
    draftNotes,
    savedNotes,
    notice,
    save: saveState,
  };
}

export function useGallery(code, scope) {
  const [state, setState] = useState(() => initial(scope));
  // The scope that is live now, with its in-flight requests.
  const live = useRef(null);

  const update = useCallback((store, change) => {
    setState((prev) => {
      if (live.current !== store) return prev;
      // The first change in a new scope starts from that scope's empty state.
      return change(prev.scope === store.scope ? prev : initial(store.scope));
    });
  }, []);

  // Reads the gallery. keep: leave the screen as it is while reading (refresh after a 409);
  // otherwise the load states show (first load, Thử lại).
  const load = useCallback(
    (store, keep) => {
      store.get?.abort();
      const controller = new AbortController();
      store.get = controller;
      if (!keep) update(store, (prev) => ({ ...prev, status: 'loading', error: null }));
      getGallery(store.code, controller.signal).then(
        (data) => {
          if (store.get !== controller) return;
          store.get = null;
          update(store, (prev) => withGallery(prev, data.gallery, 'load'));
        },
        (error) => {
          if (error?.name === 'AbortError' || store.get !== controller) return;
          store.get = null;
          // A failed refresh keeps the gallery on screen; the error of the action stays.
          if (!keep) update(store, (prev) => ({ ...prev, status: 'error', error }));
        },
      );
    },
    [update],
  );

  useEffect(() => {
    const store = { scope, code, get: null, save: null, receive: null };
    live.current = store;
    if (code) load(store, false);
    return () => {
      store.get?.abort();
      store.save?.abort();
      store.receive?.abort();
      if (live.current === store) live.current = null;
      // Forget this visit: coming back to the same booking loads it afresh, never shows a
      // draft or an answer of the visit before.
      setState((prev) => (prev.scope === store.scope ? initial(null) : prev));
    };
  }, [scope, code, load]);

  const reload = useCallback(() => {
    const store = live.current;
    if (store && !store.save && !store.receive) load(store, false);
  }, [load]);

  const setDraft = useCallback(
    (ids) => {
      const store = live.current;
      if (!store || store.save) return;
      update(store, (prev) => ({
        ...prev,
        draft: ids,
        notice: null,
        save: prev.save.status === 'error' ? IDLE : prev.save,
      }));
    },
    [update],
  );

  // Sends the draft the screen shows now (the one this render passed to the view). The
  // controller in `store.save` is the guard: a second press while it is out sends nothing.
  const shownDraft = state.scope === scope && state.status === 'ready' ? state.draft : null;
  const shownNotes = state.scope === scope ? state.draftNotes : null;
  const setNote = useCallback(
    (id, text) => {
      const store = live.current;
      if (!store || store.save) return;
      update(store, (prev) =>
        !prev.draft?.includes(id)
          ? prev
          : {
              ...prev,
              draftNotes: { ...prev.draftNotes, [id]: text },
              notice: null,
              save: prev.save.status === 'error' ? IDLE : prev.save,
            },
      );
    },
    [update],
  );
  const save = useCallback(() => {
    const store = live.current;
    if (!store || store.save || store.receive || !shownDraft) return;
    const sent = shownDraft;
    if (sent.some((id) => (shownNotes?.[id] ?? '').length > 500)) return;
    store.get?.abort();
    store.get = null;
    const controller = new AbortController();
    store.save = controller;
    update(store, (prev) => ({
      ...prev,
      notice: null,
      save: { status: 'saving', error: null, sentIds: sent },
    }));
    saveSelection(store.code, sent, controller.signal, notesFor(sent, shownNotes ?? {})).then(
      (data) => {
        if (store.save !== controller) return;
        store.save = null;
        update(store, (prev) => ({ ...withGallery(prev, data.gallery, 'save'), save: IDLE }));
      },
      (error) => {
        if (error?.name === 'AbortError' || store.save !== controller) return;
        store.save = null;
        update(store, (prev) => ({ ...prev, save: { status: 'error', error, sentIds: sent } }));
        // 409: the booking is no longer open to changes; read what the server says now.
        if (error?.status === 409) load(store, true);
      },
    );
  }, [shownDraft, shownNotes, load, update]);

  const receive = useCallback(() => {
    const store = live.current;
    if (!store || store.save || store.receive) return;
    store.get?.abort();
    store.get = null;
    const controller = new AbortController();
    store.receive = controller;
    update(store, (prev) => ({ ...prev, receive: { status: 'sending', error: null } }));
    receivePhotos(store.code, controller.signal).then(
      (data) => {
        if (store.receive !== controller) return;
        store.receive = null;
        update(store, (prev) => ({
          ...withGallery(prev, data.gallery, 'receive'),
          receive: { status: 'done', error: null },
        }));
      },
      (error) => {
        if (error?.name === 'AbortError' || store.receive !== controller) return;
        store.receive = null;
        update(store, (prev) => ({ ...prev, receive: { status: 'error', error } }));
        if (error?.status === 409) load(store, true);
      },
    );
  }, [load, update]);

  const current = state.scope === scope ? state : initial(scope);
  return { ...current, reload, setDraft, setNote, onSave: save, onReceive: receive };
}
