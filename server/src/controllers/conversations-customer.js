// Parses the requests of docs/api/conversations-customer.md, with the field messages of its tables,
// and shapes the answers. Every check of a request runs before any thread is looked up, so a 400
// always comes before a 404 or a 403.
import { validationFailed } from '../errors.js';
import * as repository from '../repositories/conversations-customer.js';
import * as service from '../services/conversations-customer.js';
import { vnParts } from '../time.js';

const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const BAD_ID = 'Mã hội thoại không hợp lệ.';
const MAX_ID = 100;
const MAX_TEXT = 2000;
const MAX_SHOOT_TYPE = 100;
const MAX_PROPOSAL_ID = 100;
const NO_PACKAGE_HEADCOUNT = { min: 1, max: 100 };
const MSG = {
  kind: 'Loại tin nhắn không hợp lệ.',
  textMissing: 'Nhập nội dung tin nhắn.',
  textLong: 'Tin nhắn tối đa 2000 ký tự.',
  request: 'Nhập thông tin yêu cầu đặt lịch.',
  packageId: 'Chọn gói chụp có trong danh mục.',
  shootType: 'Nhập loại buổi chụp (tối đa 100 ký tự).',
  preferredStart: 'Chọn ngày giờ mong muốn.',
  extras: 'Dịch vụ thêm không hợp lệ.',
  headcount: 'Nhập số người nguyên từ 1 đến 100.',
  headcountFixed: 'Gói cố định không nhận số người.',
  proposalId: 'Thiếu mã đề xuất.',
  decision: 'Chọn đồng ý hoặc từ chối.',
};
const MESSAGE_FIELDS = ['kind', 'conversationId', 'text', 'request'];
const REQUEST_FIELDS = ['packageId', 'shootType', 'preferredStart', 'extras', 'headcount'];
const ANSWER_FIELDS = ['proposalId', 'decision'];
// `YYYY-MM-DDTHH:MM(:SS)+07:00`, the only form the contract accepts for a preferred time.
const VN_TIME = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(:\d{2})?\+07:00$/;

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const has = (object, key) => Object.hasOwn(object, key);
const ctxOf = (req) => ({ db: req.app.locals.db, now: req.app.locals.now, user: req.user });

// Only `mode` (the mock's mode switch) may be in the query; it is accepted and ignored.
function refuseQuery(req, fields) {
  for (const key of Object.keys(req.query)) {
    if (key !== 'mode') fields[key] = UNSUPPORTED;
  }
}

// A conversationId: a string not empty after trimming, at most 100 characters as sent.
const isValidId = (value) =>
  typeof value === 'string' && value.trim() !== '' && value.length <= MAX_ID;

function throwIfAny(fields) {
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
}

function readBody(req) {
  if (req.is('json') === false) {
    throw validationFailed({}, 'Nội dung gửi lên phải là JSON (Content-Type: application/json).');
  }
  const body = req.body ?? {};
  if (!isPlainObject(body))
    throw validationFailed({}, 'Nội dung gửi lên phải là một đối tượng JSON.');
  return body;
}

/**
 * A real Vietnam calendar time, canonical with seconds; null when the form is wrong or the date
 * does not exist (Date would turn 2026-02-30 into 2 March, so the parts are compared back).
 */
function preferredStartOf(value) {
  if (typeof value !== 'string') return null;
  const match = VN_TIME.exec(value);
  if (!match) return null;
  const time = new Date(value);
  if (Number.isNaN(time.getTime())) return null;
  const canonical = `${match[1]}T${match[2]}${match[3] ?? ':00'}+07:00`;
  return vnParts(time).iso === canonical ? canonical : null;
}

const inRange = (value, { min, max }) => Number.isInteger(value) && value >= min && value <= max;

/**
 * Checks `request` of a booking request against the catalogue and returns the payload to store:
 * the sent fields plus `package` and, with a package, its `shootType`.
 */
async function parseRequest(db, raw, fields) {
  const at = (key) => `request.${key}`;
  for (const key of Object.keys(raw)) {
    if (!REQUEST_FIELDS.includes(key)) fields[at(key)] = UNSUPPORTED;
  }

  let pkg = null;
  const { packageId } = raw;
  const withPackage = typeof packageId === 'string';
  if (withPackage) {
    pkg = await repository.findPackage(db, packageId);
    if (!pkg) fields[at('packageId')] = MSG.packageId;
  } else if (packageId !== null) {
    fields[at('packageId')] = MSG.packageId;
  }

  let shootType;
  if (withPackage) {
    if (has(raw, 'shootType')) fields[at('shootType')] = UNSUPPORTED;
  } else if (packageId === null) {
    shootType = typeof raw.shootType === 'string' ? raw.shootType.trim() : '';
    if (shootType === '' || shootType.length > MAX_SHOOT_TYPE) {
      fields[at('shootType')] = MSG.shootType;
    }
  }

  const preferredStart = preferredStartOf(raw.preferredStart);
  if (!preferredStart) fields[at('preferredStart')] = MSG.preferredStart;

  const { extras } = raw;
  const shared = new Set(await repository.extraNames(db));
  if (
    !Array.isArray(extras) ||
    !extras.every((name) => typeof name === 'string' && shared.has(name)) ||
    new Set(extras).size !== extras.length
  ) {
    fields[at('extras')] = MSG.extras;
  }

  const { headcount } = raw;
  const sentCount = has(raw, 'headcount');
  if (pkg?.pricing === 'fixed') {
    if (sentCount) fields[at('headcount')] = MSG.headcountFixed;
  } else if (pkg?.pricing === 'perPerson') {
    const limits = { min: pkg.headcount_min, max: pkg.headcount_max };
    if (!inRange(headcount, limits)) fields[at('headcount')] = MSG.headcount;
  } else if (packageId === null && sentCount && !inRange(headcount, NO_PACKAGE_HEADCOUNT)) {
    fields[at('headcount')] = MSG.headcount;
  }

  const request = {
    packageId: pkg ? pkg.id : null,
    package: pkg ? pkg.name : null,
    shootType: pkg ? pkg.shoot_type : shootType,
    preferredStart,
    extras,
  };
  if (sentCount) request.headcount = headcount;
  return request;
}

/** GET /api/conversations */
export async function list(req, res) {
  const fields = {};
  refuseQuery(req, fields);
  throwIfAny(fields);
  res.json({ conversations: await service.listConversations(ctxOf(req)) });
}

/** GET /api/conversations/{conversationId} */
export async function detail(req, res) {
  const fields = {};
  refuseQuery(req, fields);
  const { conversationId } = req.params;
  if (!isValidId(conversationId)) fields.conversationId = BAD_ID;
  throwIfAny(fields);
  res.json({ conversation: await service.getConversation(ctxOf(req), conversationId) });
}

/** POST /api/conversations/messages */
export async function send(req, res) {
  const body = readBody(req);
  const fields = {};
  refuseQuery(req, fields);
  for (const key of Object.keys(body)) {
    if (!MESSAGE_FIELDS.includes(key)) fields[key] = UNSUPPORTED;
  }

  const { kind } = body;
  if (kind !== 'text' && kind !== 'bookingRequest') fields.kind = MSG.kind;
  if (has(body, 'conversationId') && !isValidId(body.conversationId)) {
    fields.conversationId = BAD_ID;
  }
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (text === '') fields.text = MSG.textMissing;
  else if (text.length > MAX_TEXT) fields.text = MSG.textLong;

  let request;
  if (kind === 'bookingRequest') {
    if (!isPlainObject(body.request)) fields.request = MSG.request;
    else request = await parseRequest(req.app.locals.db, body.request, fields);
  } else if (kind === 'text' && has(body, 'request')) {
    fields.request = UNSUPPORTED;
  }
  throwIfAny(fields);

  const message = { kind, text, request };
  if (has(body, 'conversationId')) message.conversationId = body.conversationId;
  res.status(201).json({ conversation: await service.sendMessage(ctxOf(req), message) });
}

/** POST /api/conversations/{conversationId}/proposal-answers */
export async function answer(req, res) {
  const body = readBody(req);
  const fields = {};
  refuseQuery(req, fields);
  const { conversationId } = req.params;
  if (!isValidId(conversationId)) fields.conversationId = BAD_ID;
  for (const key of Object.keys(body)) {
    if (!ANSWER_FIELDS.includes(key)) fields[key] = UNSUPPORTED;
  }
  const { proposalId, decision } = body;
  if (
    typeof proposalId !== 'string' ||
    proposalId.trim() === '' ||
    proposalId.length > MAX_PROPOSAL_ID
  ) {
    fields.proposalId = MSG.proposalId;
  }
  if (decision !== 'accepted' && decision !== 'declined') fields.decision = MSG.decision;
  throwIfAny(fields);

  const conversation = await service.answer(ctxOf(req), conversationId, { proposalId, decision });
  res.status(201).json({ conversation });
}

/**
 * The router's last handler: a path ID that cannot be URL-decoded. Express raises a URIError while
 * matching `:conversationId`; it answers the contract's 400 instead of the generic 500.
 */
export function badPathId(err, _req, _res, next) {
  if (err instanceof URIError) return next(validationFailed({ conversationId: BAD_ID }));
  return next(err);
}
