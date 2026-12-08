import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7 } from './helpers/f7.js';
import { tokenFor } from './helpers/index.js';

const f = useF7();
test('F7 reserved object-property names are rejected as unknown body fields', async () => {
  const body = JSON.parse(
    '{"bookingCode":"GS-1024","type":"deposit","__proto__":{"role":"admin"}}',
  );
  const response = await f.server.request('POST', '/api/payments', {
    token: tokenFor('linh'),
    body,
  });
  assert.equal(response.status, 400);
  assert.equal(Object.hasOwn(response.body.error.details.fields, '__proto__'), true);
  await f.create();
});
