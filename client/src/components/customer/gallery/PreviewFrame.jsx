import { useEffect, useRef } from 'react';

// One private preview as the view shows it. The bytes never come from `preview.url`
// here: GET /api/previews/{photoId} needs the Bearer header, so the container fetches
// them and hands an object URL in `image` ({ status: 'loading' | 'ready' | 'error', src }).
// No `image` yet means nothing was asked for: `onNeed` is called once the frame is near
// the screen, and the container decides whether to fetch.
export default function PreviewFrame({ preview, image, onNeed, className = '' }) {
  const ref = useRef(null);
  const status = image?.status;

  useEffect(() => {
    if (status || !onNeed) return undefined;
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      onNeed(preview.photoId);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          onNeed(preview.photoId);
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [status, onNeed, preview.photoId]);

  return (
    <span ref={ref} className={`cu-g-frame ${className}`} data-state={status ?? 'idle'}>
      {status === 'ready' && image.src ? (
        <img src={image.src} alt={preview.alt} draggable="false" decoding="async" />
      ) : (
        <span className="cu-g-frame-state">
          {status === 'error' ? (
            <span className="cu-g-frame-error">Không tải được ảnh</span>
          ) : (
            <span className="cu-visually-hidden">Đang tải ảnh</span>
          )}
        </span>
      )}
    </span>
  );
}
