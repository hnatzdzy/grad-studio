// Payments of mock/data/studio.json, and the two payments of Phúc's completed GS-1019. pay-9004 is a deposit still running: its window is around
// APP_NOW (2026-10-23T14:00 in .env.example), so cancelling or moving GS-1021 is refused while it
// runs (PO 20, 21). The mock shifts this window to its start time instead.

import { insertMany } from './bulk.js';

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM payments');
}

const PAYMENTS = [
  [
    'pay-9001',
    'GS-1022',
    'deposit',
    540000,
    'Đã thanh toán',
    '2026-10-22T08:00',
    '2026-10-22T08:15',
    '2026-10-22T08:01',
  ],
  [
    'pay-9002',
    'GS-1022',
    'remaining',
    1260000,
    'Đã thanh toán',
    '2026-10-22T18:00',
    '2026-10-22T18:15',
    '2026-10-22T18:01',
  ],
  [
    'pay-9003',
    'GS-1023',
    'deposit',
    540000,
    'Đã thanh toán',
    '2026-10-23T08:00',
    '2026-10-23T08:15',
    '2026-10-23T08:01',
  ],
  [
    'pay-9004',
    'GS-1021',
    'deposit',
    540000,
    'Chờ thanh toán',
    '2026-10-23T13:55',
    '2026-10-23T14:10',
    null,
  ],
  [
    'pay-9005',
    'GS-1020',
    'deposit',
    207000,
    'Đã thanh toán',
    '2026-10-15T09:00',
    '2026-10-15T09:15',
    '2026-10-15T09:01',
  ],
  [
    'pay-9006',
    'GS-1019',
    'deposit',
    207000,
    'Đã thanh toán',
    '2026-10-08T10:10',
    '2026-10-08T10:25',
    '2026-10-08T10:11',
  ],
  [
    'pay-9007',
    'GS-1019',
    'remaining',
    483000,
    'Đã thanh toán',
    '2026-10-11T18:00',
    '2026-10-11T18:15',
    '2026-10-11T18:01',
  ],
];

const vn = (local) => (local ? `${local}:00+07:00` : null);

/** @param {import('pg').PoolClient} client */
export async function insert(client) {
  await insertMany(
    client,
    'payments',
    ['id', 'booking_code', 'type', 'amount', 'status', 'created_at', 'expires_at', 'settled_at'],
    PAYMENTS.map(([id, code, type, amount, status, created, expires, settled]) => [
      id,
      code,
      type,
      amount,
      status,
      vn(created),
      vn(expires),
      vn(settled),
    ]),
  );
  await client.query("SELECT setval('payment_number_seq', 1, false)");
}
