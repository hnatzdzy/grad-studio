import { validationFailed } from '../errors.js';

const MESSAGES = {
  unsupported: 'Trường này không được hỗ trợ.',
  required: 'Trường này là bắt buộc.',
  type: 'Giá trị không đúng kiểu.',
  range: 'Giá trị nằm ngoài giới hạn cho phép.',
  oneOf: 'Giá trị không nằm trong danh sách cho phép.',
  pattern: 'Giá trị không đúng định dạng.',
};

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function checkType(spec, value) {
  switch (spec.type) {
    case 'string':
      return typeof value === 'string';
    case 'integer':
      return Number.isInteger(value);
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'array':
      return Array.isArray(value);
    case 'object':
      return isPlainObject(value);
    default:
      throw new Error(`Unknown field type "${spec.type}" in a validateBody schema`);
  }
}

// Returns the key of the message that applies, or null when the value is acceptable.
function checkLimits(spec, value) {
  if (spec.type === 'string') {
    if (spec.minLength !== undefined && value.length < spec.minLength) return 'range';
    if (spec.maxLength !== undefined && value.length > spec.maxLength) return 'range';
    if (spec.pattern && !spec.pattern.test(value)) return 'pattern';
  }
  if (spec.type === 'integer' || spec.type === 'number') {
    if (spec.min !== undefined && value < spec.min) return 'range';
    if (spec.max !== undefined && value > spec.max) return 'range';
  }
  if (spec.type === 'array') {
    if (spec.minItems !== undefined && value.length < spec.minItems) return 'range';
    if (spec.maxItems !== undefined && value.length > spec.maxItems) return 'range';
  }
  if (spec.oneOf && !spec.oneOf.includes(value)) return 'oneOf';
  return null;
}

// Checks one value against its spec and records at most one message under its path.
function validateValue(spec, value, path, fields) {
  const say = (key) => {
    fields[path] = spec.message ?? MESSAGES[key];
  };
  if (value === undefined) {
    if (spec.required) say('required');
    return;
  }
  if (value === null && spec.nullable) return;
  if (!checkType(spec, value)) return say('type');
  const limit = checkLimits(spec, value);
  if (limit) return say(limit);

  if (spec.type === 'object' && spec.fields) validateObject(spec.fields, value, path, fields);
  if (spec.type === 'array' && spec.items) {
    value.forEach((item, index) => validateValue(spec.items, item, `${path}[${index}]`, fields));
  }
}

// A key of the value that is not in the schema is refused, not ignored.
function validateObject(schema, value, path, fields) {
  const prefix = path ? `${path}.` : '';
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(schema, key)) fields[`${prefix}${key}`] = MESSAGES.unsupported;
  }
  for (const [key, spec] of Object.entries(schema)) {
    validateValue(spec, value[key], `${prefix}${key}`, fields);
  }
}

/**
 * Middleware that checks `req.body` against a schema before the route runs. A field that is not
 * in the schema is refused. The answer is 400 VALIDATION_FAILED with one message per field in
 * `details.fields`, keyed like `items[0].end`.
 *
 * A schema maps each field name to a spec:
 *   { type: 'string' | 'integer' | 'number' | 'boolean' | 'array' | 'object',
 *     required?, nullable?, message?,       // `message` replaces the default Vietnamese message
 *     minLength?, maxLength?, pattern?,     // string
 *     min?, max?,                           // integer, number
 *     minItems?, maxItems?, items?: spec,   // array
 *     fields?: schema,                      // object
 *     oneOf?: [allowed values] }
 *
 * @param {Record<string, object>} schema
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    if (req.is('json') === false) {
      return next(
        validationFailed({}, 'Nội dung gửi lên phải là JSON (Content-Type: application/json).'),
      );
    }
    const body = req.body ?? {};
    if (!isPlainObject(body)) {
      return next(validationFailed({}, 'Nội dung gửi lên phải là một đối tượng JSON.'));
    }
    const fields = {};
    validateObject(schema, body, '', fields);
    if (Object.keys(fields).length > 0) return next(validationFailed(fields));
    return next();
  };
}
