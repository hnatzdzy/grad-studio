import { validationFailed } from '../errors.js';
import { receipts } from '../services/payment-receipts.js';
import { readFields } from './f7-input.js';
export async function list(req, res) {
  res.set('Cache-Control', 'private, no-store');
  if (
    Object.keys(req.query).length ||
    Object.keys(readFields(req)).length ||
    !/^GS-[0-9]{4,}$/.test(req.params.code)
  )
    throw validationFailed();
  res.json({ receipts: await receipts(req.app.locals.db, req.params.code, req.user) });
}
