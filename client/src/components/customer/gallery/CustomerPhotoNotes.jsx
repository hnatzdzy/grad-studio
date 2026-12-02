import { useId } from 'react';

export default function CustomerPhotoNotes({ ids, notes, onChange, locked, saving, error }) {
  const uid = useId();
  if (!ids.length) return null;
  return (
    <section className="cu-g-photo-notes" aria-labelledby={uid + '-title'}>
      <h2 className="cu-label" id={uid + '-title'}>
        Ghi chú cho studio
      </h2>
      <p className="cu-muted">
        Ghi yêu cầu cho từng ảnh đã chọn, tối đa 500 ký tự mỗi ảnh. Ghi chú được lưu cùng lựa chọn
        ảnh và gửi cho người chỉnh ảnh.
      </p>
      {ids.map((photoId, index) => {
        const id = uid + '-note-' + index;
        const value = notes?.[photoId] ?? '';
        const message =
          value.length > 500
            ? 'Ghi chú tối đa 500 ký tự.'
            : error?.details?.fields?.['notes.' + photoId];
        return (
          <div className="field" key={photoId}>
            <label htmlFor={id}>Ghi chú ảnh {photoId}</label>
            <textarea
              id={id}
              data-customer-note={photoId}
              value={value}
              rows={2}
              maxLength={500}
              readOnly={Boolean(locked)}
              disabled={saving}
              aria-invalid={message ? 'true' : undefined}
              aria-describedby={message ? id + '-error' : undefined}
              onChange={(event) => onChange(photoId, event.target.value)}
            />
            {message && (
              <p className="field-error" id={id + '-error'}>
                {message}
              </p>
            )}
          </div>
        );
      })}
      {error?.details?.fields?.notes && (
        <p role="alert" className="field-error">
          {error.details.fields.notes}
        </p>
      )}
    </section>
  );
}
