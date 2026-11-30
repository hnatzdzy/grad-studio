import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// payments.md: a payment whose part (deposit or remaining) was already paid by another
// payment of the booking stays `Chờ thanh toán`, even after the booking is cancelled.

const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const handled = 'Khoản thanh toán này đã được xử lý.';

async function startMock(t) {
  const server = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  const exited = once(server, 'exit');
  t.after(async () => {
    server.kill();
    await exited;
  });
  const first = await Promise.race([
    once(server.stdout, 'data'),
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  const base = /http:\/\/localhost:\d+/.exec(first[0].toString())[0] + '/api';
  server.stdout.resume();

  const tokens = {};
  async function call(method, path, body, role = 'thao') {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(tokens[role] ? { Authorization: 'Bearer ' + tokens[role] } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json() };
  }
  for (const role of ['linh', 'thao']) {
    const { json } = await call(
      'POST',
      '/auth/login',
      { email: role + '@gradstudio.test', password: 'demo1234' },
      null,
    );
    tokens[role] = json.token;
  }
  return { call };
}

async function createWithTwoDeposits(call) {
  const created = await call('POST', '/admin/bookings', {
    conversationId: 'conv-linh-1024',
    assignments,
  });
  assert.equal(created.status, 201, JSON.stringify(created.json));
  assert.equal(created.json.booking.status, 'Chờ cọc 30%');
  const body = { bookingCode: 'GS-1024', type: 'deposit' };
  const first = await call('POST', '/payments', body, 'linh');
  const second = await call('POST', '/payments', body, 'linh');
  assert.equal(first.status, 201, JSON.stringify(first.json));
  assert.equal(second.status, 201, JSON.stringify(second.json));
  return { booking: created.json.booking, pay1: first.json.payment, pay2: second.json.payment };
}

const settle = (call, payment) =>
  call('POST', '/payments/' + payment.id + '/result', { outcome: 'success' }, 'linh');

async function paymentsOf(call) {
  const { status, json } = await call('GET', '/admin/bookings/GS-1024');
  assert.equal(status, 200, JSON.stringify(json));
  return json.booking;
}

// Steps 5 onward are the same on both paths: pay-1 is refused, then the booking is cancelled,
// then pay-1 is sent twice more; it must stay `Chờ thanh toán` and only pay-2 counts as paid.
async function cancelAndResend(call, pay1, pay2) {
  const early = await settle(call, pay1);
  assert.equal(early.status, 409, JSON.stringify(early.json));
  assert.equal(early.json.error.message, handled);
  let booking = await paymentsOf(call);
  assert.equal(booking.payments.find((p) => p.id === pay1.id).status, 'Chờ thanh toán');

  const cancelled = await call('POST', '/admin/bookings/GS-1024/cancel');
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.json));
  assert.equal(cancelled.json.booking.status, 'Đã hủy');

  for (const attempt of ['after the cancel', 'once more']) {
    const late = await settle(call, pay1);
    assert.equal(late.status, 409, attempt + ' ' + JSON.stringify(late.json));
    assert.equal(late.json.error.code, 'INVALID_STATUS', attempt);
    assert.equal(late.json.error.message, handled, attempt);

    booking = await paymentsOf(call);
    assert.equal(booking.status, 'Đã hủy', attempt);
    const byId = Object.fromEntries(booking.payments.map((p) => [p.id, p.status]));
    assert.equal(byId[pay1.id], 'Chờ thanh toán', attempt);
    assert.equal(byId[pay2.id], 'Đã thanh toán', attempt);
    const paidDeposits = booking.payments.filter(
      (p) => p.type === 'deposit' && p.status === 'Đã thanh toán',
    );
    assert.deepEqual(
      paidDeposits.map((p) => p.id),
      [pay2.id],
      attempt,
    );
    assert.equal(
      paidDeposits.reduce((sum, p) => sum + p.amount, 0),
      540000,
      attempt,
    );
  }
}

test('a deposit paid by another attempt is not paid again after the booking is cancelled', async (t) => {
  const { call } = await startMock(t);
  const { pay1, pay2 } = await createWithTwoDeposits(call);

  const paid = await settle(call, pay2);
  assert.equal(paid.status, 200, JSON.stringify(paid.json));
  assert.equal(paid.json.booking.status, 'Đã đặt lịch');

  await cancelAndResend(call, pay1, pay2);
});

test('a deposit kept after SLOT_CLASH is not paid again after the booking is cancelled', async (t) => {
  const { call } = await startMock(t);
  const { booking, pay1, pay2 } = await createWithTwoDeposits(call);

  // As in admin-workflow.test.mjs: GS-1023 (Đã đặt lịch) moves onto GS-1024's slot.
  const items = booking.items.map(({ resources, start, end }) => ({
    resources,
    start: start.replace(/2026-10-\d\d/, '2026-10-24'),
    end: end.replace(/2026-10-\d\d/, '2026-10-24'),
  }));
  const moved = await call('PATCH', '/admin/bookings/GS-1023/schedule', { items });
  assert.equal(moved.status, 200, JSON.stringify(moved.json));

  const clash = await settle(call, pay2);
  assert.equal(clash.status, 409, JSON.stringify(clash.json));
  assert.equal(clash.json.error.code, 'SLOT_CLASH');
  const waiting = await paymentsOf(call);
  assert.equal(waiting.status, 'Chờ cọc 30%');
  assert.equal(waiting.payments.find((p) => p.id === pay2.id).status, 'Đã thanh toán');

  await cancelAndResend(call, pay1, pay2);
});
