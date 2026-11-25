// The three states every data screen shows: loading, an error with Thử lại, and empty.
// status comes from useApi(): 'loading', 'error' or 'ready'.
export default function AsyncView({
  status,
  error,
  onRetry,
  isEmpty = false,
  loadingMessage = 'Đang tải…',
  emptyMessage = 'Chưa có dữ liệu.',
  children,
}) {
  if (status === 'loading') {
    return (
      <p className="async-status" role="status">
        {loadingMessage}
      </p>
    );
  }

  if (status === 'error') {
    return (
      <div className="async-error" role="alert">
        <p>{error?.message ?? 'Có lỗi xảy ra, vui lòng thử lại.'}</p>
        <button type="button" className="button" onClick={onRetry}>
          Thử lại
        </button>
      </div>
    );
  }

  if (isEmpty) return <p className="async-empty">{emptyMessage}</p>;

  return children;
}
