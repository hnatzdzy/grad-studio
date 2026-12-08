import * as service from '../services/reminders.js';
import { ctxOf, readFields, checkFields } from './f7-input.js';
export async function list(req, res) {
  checkFields(readFields(req));
  res.json(await service.list(ctxOf(req)));
}
