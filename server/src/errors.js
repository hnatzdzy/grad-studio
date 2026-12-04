// The one error type of the server. The error handler (middleware/error.js) turns it into the
// one error shape of docs/api/README.md: { error: { code, message, details } }.

export class AppError extends Error {
  /**
   * @param {number} status HTTP status
   * @param {string} code UPPER_SNAKE_CASE, from the table in docs/api/README.md
   * @param {string} message Vietnamese, safe to show to the user as it is
   * @param {object} [details] machine-readable; for validation: { fields: { <field>: <message> } }
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập.');

export const forbidden = () =>
  new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');

export const notFound = (message = 'Không tìm thấy nội dung này.', details) =>
  new AppError(404, 'NOT_FOUND', message, details);

export const validationFailed = (fields = {}, message = 'Dữ liệu chưa hợp lệ.') =>
  new AppError(400, 'VALIDATION_FAILED', message, { fields });
