import PreviewFrame from './PreviewFrame.jsx';
import { photoNumber } from './galleryModel.js';

// The grid view (export: the Lưới list of ChoosePhotosPage). Each tile is a real checkbox
// with its label around the photo; "Xem lớn" and the photo's own Thử lại are separate
// buttons next to the label, never inside it.
export default function PhotoGrid({
  previews,
  index,
  chosen,
  disabled,
  describedBy,
  photoErrors,
  errorId,
  images,
  onToggle,
  onNeedPhoto,
  onBrokenPhoto,
  onRetryPhoto,
  onZoom,
  zoomId,
}) {
  return (
    <ul className="cu-g-grid">
      {previews.map((preview) => {
        const id = preview.photoId;
        const number = photoNumber(index.get(id) ?? 0);
        const on = chosen.has(id);
        const image = images?.[id];
        const fieldError = photoErrors.get(id);
        const described = [fieldError ? errorId(id) : null, describedBy].filter(Boolean).join(' ');
        return (
          <li
            key={id}
            className={`cu-g-tile${on ? ' is-on' : ''}${fieldError ? ' is-invalid' : ''}`}
          >
            <label className="cu-g-pick">
              <input
                type="checkbox"
                className="cu-g-check"
                data-photo-id={id}
                checked={on}
                disabled={disabled}
                aria-invalid={fieldError ? 'true' : undefined}
                aria-describedby={described || undefined}
                onChange={(event) => onToggle(id, event.target.checked)}
              />
              <span className="cu-visually-hidden">
                Chọn ảnh {number}. {preview.alt}
              </span>
              <PreviewFrame
                preview={preview}
                image={image}
                onNeed={onNeedPhoto}
                onBroken={onBrokenPhoto}
                errorText="Ảnh lỗi"
              />
              <span className="cu-g-number" aria-hidden="true">
                {number}
              </span>
            </label>
            {fieldError && <p className="field-error">{fieldError}</p>}
            {image?.status === 'error' && onRetryPhoto && (
              <button
                type="button"
                className="cu-g-retry"
                onClick={() => onRetryPhoto(id)}
                aria-label={`Thử lại ảnh ${number}`}
              >
                Thử lại
              </button>
            )}
            <button
              type="button"
              id={zoomId(id)}
              className="cu-g-zoom"
              onClick={() => onZoom(id)}
              aria-label={`Xem lớn ảnh ${number}`}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
              </svg>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
