import { useCallback } from 'react';
import { listBookingReviews } from '../../api/bookingReviews.js';
import { useApi } from '../../api/useApi.js';

export function usePublicReviews(serviceId) {
  const load = useCallback(() => listBookingReviews(serviceId), [serviceId]);
  return useApi(load);
}

// Home covers every catalogue service. Each ID still comes from that API and each request is
// filtered; the legacy catalogue quotes are never included. Wait for all requests before offering
// Retry, so one early rejection cannot restart other requests that are still pending.
export function useServiceReviews(services) {
  const key = JSON.stringify(services.map((service) => service.serviceId));
  const load = useCallback(async () => {
    const results = await Promise.allSettled(JSON.parse(key).map(listBookingReviews));
    const failed = results.find((result) => result.status === 'rejected');
    if (failed) throw failed.reason;
    const reviews = results.flatMap((result) => result.value.reviews);
    reviews.sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        (a.reviewId < b.reviewId ? -1 : a.reviewId > b.reviewId ? 1 : 0),
    );
    return { reviews };
  }, [key]);
  return useApi(load);
}
