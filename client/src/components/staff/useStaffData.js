import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { useApi } from '../../api/useApi.js';
import { getStaffJob, JOB_ID } from '../../api/staffJobs.js';
import { useViewToken } from '../customer/useViewToken.js';

// useApi hides the old loader's data synchronously and drops late reads. A new
// sign-in, even by the same person, gets a new loader instead of another user's jobs.
export function useStaffData(load) {
  const { user } = useAuth();
  const loader = useCallback(() => {
    if (!user) return Promise.reject(new Error('Bạn cần đăng nhập.'));
    return load();
  }, [load, user]);
  return useApi(loader);
}

export function useStaffJob(id) {
  const valid = JOB_ID.test(id);
  const load = useCallback(() => (valid ? getStaffJob(id) : Promise.resolve(null)), [id, valid]);
  return { ...useStaffData(load), valid };
}

// Guard before render, cancel on leave, and never apply an old action to a new visit.
export function useStaffAction(id) {
  const { key } = useLocation();
  const { user } = useAuth();
  const view = useViewToken(key + id);
  const pending = useRef(null);
  const [action, setAction] = useState(null);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [id, key, user],
  );
  async function run(task, accepted, reconcile) {
    if (pending.current) return;
    const controller = new AbortController();
    const claim = view.capture();
    pending.current = controller;
    setAction({ key, user, id, busy: true, error: null });
    try {
      const data = await task(controller.signal);
      if (!view.isCurrent(claim)) return;
      setAction({ key, user, id, busy: false, error: null });
      accepted(data);
    } catch (error) {
      if (error.name === 'AbortError' || !view.isCurrent(claim)) return;
      setAction({ key, user, id, busy: false, error });
      if (error.status === 409 || error.status === 0 || error.status >= 500) reconcile();
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }
  const current = action?.key === key && action?.user === user && action?.id === id ? action : null;
  function clearError() {
    if (!pending.current) setAction(null);
  }
  return { busy: current?.busy ?? false, error: current?.error ?? null, run, clearError };
}
