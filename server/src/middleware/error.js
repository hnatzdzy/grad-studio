import { AppError, notFound, validationFailed } from '../errors.js';

/** Last route: a path that no router answered. */
export function notFoundHandler(_req, _res, next) {
  next(notFound());
}

// Errors the body parser raises for a request body it cannot read.
function fromBodyParser(err) {
  if (err.type === 'entity.parse.failed') {
    return validationFailed({}, 'Nội dung gửi lên không phải JSON hợp lệ.');
  }
  if (err.type === 'entity.too.large') {
    return validationFailed({}, 'Nội dung gửi lên quá lớn.');
  }
  if (typeof err.type === 'string' && err.status >= 400 && err.status < 500) {
    return validationFailed({}, 'Nội dung gửi lên không đọc được.');
  }
  return null;
}

// PostgreSQL cannot store the NUL character: 22021 in a text, 22P05 in a JSON value. The database
// says so after the token, role and field checks of the route, so their answers still come first.
function fromDatabase(err) {
  return err.code === '22021' || err.code === '22P05'
    ? validationFailed({}, 'Nội dung gửi lên chứa ký tự không hợp lệ.')
    : null;
}

/**
 * The one error handler. Every answer has the shape { error: { code, message, details? } }; an
 * error the server did not expect is logged here and answered with a generic message, never with
 * its text or its stack.
 * @param {{ error: (err: unknown) => void }} logger
 */
export function createErrorHandler(logger) {
  // Express reads the four parameters to know this is an error handler.
  return (err, _req, res, next) => {
    if (res.headersSent) return next(err);

    // Express tags an undecodable route parameter with 400 before the route can validate it.
    // An application URIError without that status is still an unexpected server failure.
    const invalidPath = err instanceof URIError && err.status === 400;
    const known =
      err instanceof AppError
        ? err
        : invalidPath
          ? validationFailed({}, 'Đường dẫn không hợp lệ.')
          : (fromBodyParser(err) ?? fromDatabase(err));
    if (known) {
      const error = { code: known.code, message: known.message };
      if (known.details !== undefined) error.details = known.details;
      return res.status(known.status).json({ error });
    }

    logger.error(err);
    return res
      .status(500)
      .json({ error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' } });
  };
}
