import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { getBooking } from '../../../api/customerBookings.js';

// F9: the customer booking (GET /api/bookings/{code}) that the payment dialog of F7 shows:
// code, shoot type, the first milestone and the remaining amount. Only the gallery decides
// whether the 70% can be paid; this hook only supplies what the dialog prints.
//
// One request per visit of one booking in one sign-in (`scope` from galleryScope, and the
// router's location key). Leaving, another booking or another sign-in aborts it, and an
// answer that still arrives for an earlier visit is dropped. Thử lại sends nothing while a
// request is out. A failure here never touches the gallery, the draft or the notes.
export function usePaymentBooking(code, scope) {
  const { key } = useLocation();
  const visit = `${scope}|${key}`;
  const [state, setState] = useState({
    visit: null,
    status: 'loading',
    booking: null,
    error: null,
  });
  const live = useRef(null);

  // Sends the GET for a store, at most one at a time. The first load of a visit shows
  // `loading` from the derived state below; Thử lại sets it before calling this.
  const load = useCallback((store) => {
    const controller = new AbortController();
    store.get = controller;
    getBooking(store.code, controller.signal).then(
      ({ booking }) => {
        if (store.get !== controller) return;
        store.get = null;
        if (live.current !== store) return;
        if (booking?.code !== store.code) {
          setState({
            visit: store.visit,
            status: 'error',
            booking: null,
            error: new Error('Chưa tải được thông tin booking. Vui lòng thử lại.'),
          });
          return;
        }
        setState({ visit: store.visit, status: 'ready', booking, error: null });
      },
      (error) => {
        if (error?.name === 'AbortError' || store.get !== controller) return;
        store.get = null;
        if (live.current !== store) return;
        setState({ visit: store.visit, status: 'error', booking: null, error });
      },
    );
  }, []);

  useEffect(() => {
    if (!code) return undefined;
    const store = { visit, code, get: null };
    live.current = store;
    load(store);
    return () => {
      store.get?.abort();
      store.get = null;
      if (live.current === store) live.current = null;
    };
  }, [visit, code, load]);

  const reload = useCallback(() => {
    const store = live.current;
    if (!store || store.get) return;
    setState({ visit: store.visit, status: 'loading', booking: null, error: null });
    load(store);
  }, [load]);

  const current =
    code && state.visit === visit ? state : { status: 'loading', booking: null, error: null };
  return { status: current.status, booking: current.booking, error: current.error, reload };
}
