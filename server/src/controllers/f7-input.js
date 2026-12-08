import { validationFailed } from '../errors.js';

export const unsupported = 'Trường này không được hỗ trợ.';
export const ctxOf = (req) => ({
  db: req.app.locals.db,
  config: req.app.locals.config,
  now: req.app.locals.now,
  user: req.user,
});
export function queryFields(req) {
  return Object.fromEntries(
    Object.keys(req.query)
      .filter((key) => key !== 'mode')
      .map((key) => [key, unsupported]),
  );
}
export function readFields(req) {
  const fields = Object.assign(Object.create(null), queryFields(req));
  if (
    req.body !== undefined ||
    Number(req.headers['content-length']) > 0 ||
    req.headers['transfer-encoding']
  ) {
    fields.body = 'Không gửi nội dung cho thao tác này.';
  }
  return fields;
}
export function bodyFields(req, allowed) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))
    throw validationFailed({});
  const fields = Object.assign(Object.create(null), queryFields(req));
  for (const key of Object.keys(req.body)) if (!allowed.includes(key)) fields[key] = unsupported;
  return fields;
}
export function checkFields(fields) {
  if (Object.keys(fields).length) throw validationFailed(fields);
}
