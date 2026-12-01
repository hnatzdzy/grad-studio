import { useCallback } from 'react';
import { useAuth } from '../../../auth/useAuth.js';
import { useApi } from '../../../api/useApi.js';

// A new sign-in gives a new loader identity: useApi immediately hides the old answer
// and ignores it if it arrives after this visit or session has ended.
export function useBookingData(load) {
  const { user } = useAuth();
  const loader = useCallback(() => {
    if (!user) return Promise.reject(new Error('Bạn cần đăng nhập.'));
    return load();
  }, [load, user]);
  return useApi(loader);
}
