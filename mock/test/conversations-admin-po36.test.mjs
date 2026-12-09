import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

async function startMock(t) {
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {
      env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  const exited = once(child, 'exit');
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await exited;
  });
  const [first] = await Promise.race([
    once(child.stdout, 'data'),
    exited.then(() => {
      throw new Error('Mock exited before startup');
    }),
  ]);
  child.stdout.resume();
  const base = /http:\/\/localhost:\d+/.exec(first.toString())[0] + '/api';
  const login = await fetch(base + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'thao@gradstudio.test', password: 'demo1234' }),
  });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  return async (method, path, body, status = 200) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json();
    assert.equal(res.status, status, JSON.stringify(data));
    return data;
  };
}
function metadata(proposal) {
  assert.equal(proposal.invalidationReason, null);
  assert.equal(proposal.invalidatedAt, null);
}
function conversationMetadata(conversation) {
  metadata(conversation.currentProposal);
  for (const message of conversation.messages.filter((message) => message.kind === 'proposal')) {
    metadata(message);
  }
}

test('F4 PO36 mock Admin list and detail include null invalidation metadata', async (t) => {
  const call = await startMock(t);
  const list = await call('GET', '/admin/conversations');
  const offers = list.conversations.filter((conversation) => conversation.currentProposal);
  assert.ok(offers.length > 0);
  for (const conversation of offers) metadata(conversation.currentProposal);
  for (const id of ['conv-linh-1024', 'conv-linh-pending', 'conv-reschedule-offer']) {
    const { conversation } = await call('GET', '/admin/conversations/' + id);
    conversationMetadata(conversation);
  }
});

test('F4 PO36 mock Admin reply and proposal responses include null invalidation metadata', async (t) => {
  const call = await startMock(t);
  const path = '/admin/conversations/conv-linh-pending';
  const original = (await call('GET', path)).conversation;
  const reply = await call(
    'POST',
    path + '/messages',
    { text: 'Studio sẽ kiểm tra lịch cho bạn.' },
    201,
  );
  const proposal = await call(
    'POST',
    path + '/proposals',
    {
      packageId: original.currentProposal.packageId,
      items: original.currentProposal.items.map((item) => ({
        ...item,
        start: '2026-10-26' + item.start.slice(10),
        end: '2026-10-26' + item.end.slice(10),
      })),
    },
    201,
  );
  conversationMetadata(reply.conversation);
  conversationMetadata(proposal.conversation);
});
