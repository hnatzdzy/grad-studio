import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

// These HTTP cases intentionally stay red until the customer conversation API is implemented.
// Every denial has a successful owner control: a missing router cannot count as S4 enforcement.
describe('S4 customer conversation ownership', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db });
  });
  beforeEach(() => seed(db));
  after(async () => {
    await server.close();
    await db.end();
  });
  const send = (name, method, path, body) =>
    server.request(method, path, { token: tokenFor(name), body });

  async function snapshot() {
    const conversations = await db.query('SELECT * FROM conversations ORDER BY id');
    const proposals = await db.query('SELECT * FROM proposals ORDER BY id');
    const messages = await db.query('SELECT * FROM messages ORDER BY seq');
    return [conversations.rows, proposals.rows, messages.rows];
  }

  test('S4 customer2 lists only their own conversations and Linh still lists hers', async () => {
    for (const [name, own, other] of [
      ['customer2', 'conv-customer2-question', 'conv-linh-pending'],
      ['linh', 'conv-linh-pending', 'conv-customer2-question'],
    ]) {
      const result = await send(name, 'GET', '/api/conversations');
      assert.equal(result.status, 200, `${name}: the list endpoint must exist`);
      assert.ok(result.body.conversations.some((c) => c.conversationId === own));
      assert.ok(result.body.conversations.every((c) => c.customerId === `u-${name}`));
      assert.equal(
        result.body.conversations.some((c) => c.conversationId === other),
        false,
      );
    }
  });

  test('S4 customer2 cannot read Linh chat and Linh cannot read customer2 chat', async () => {
    for (const [owner, outsider, id] of [
      ['linh', 'customer2', 'conv-linh-pending'],
      ['customer2', 'linh', 'conv-customer2-question'],
    ]) {
      const path = `/api/conversations/${id}`;
      const own = await send(owner, 'GET', path);
      assert.equal(own.status, 200, `${owner}: the detail endpoint must exist`);
      assert.equal(own.body.conversation.conversationId, id);
      const denied = await send(outsider, 'GET', path);
      assert.equal(denied.status, 403);
      assert.equal(denied.body.error.code, 'FORBIDDEN');
      assert.equal(denied.body.conversation, undefined);
    }
  });

  test('S4 customer2 can send to their own chat but cannot append to Linh chat', async () => {
    const own = await send('customer2', 'POST', '/api/conversations/messages', {
      conversationId: 'conv-customer2-question',
      kind: 'text',
      text: 'Cho mình hỏi thêm về gói chụp.',
    });
    assert.equal(own.status, 201, 'the message endpoint must accept a legitimate owner');
    assert.equal(own.body.conversation.conversationId, 'conv-customer2-question');
    const before = await snapshot();
    const denied = await send('customer2', 'POST', '/api/conversations/messages', {
      conversationId: 'conv-linh-pending',
      kind: 'text',
      text: 'Không được ghi vào hội thoại của Linh.',
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.code, 'FORBIDDEN');
    assert.deepEqual(await snapshot(), before, 'no message, thread or proposal may change');
  });

  test('S4 customer2 cannot answer Linh proposal while Linh can answer that same pending proposal', async () => {
    const path = '/api/conversations/conv-linh-pending/proposal-answers';
    const body = { proposalId: 'prop-linh-pending', decision: 'accepted' };
    const before = await snapshot();
    const denied = await send('customer2', 'POST', path, body);
    const afterDenied = await snapshot();
    const owner = await send('linh', 'POST', path, body);
    assert.equal(owner.status, 201, 'the answer endpoint must accept the owner of this proposal');
    assert.equal(owner.body.conversation.currentProposal.status, 'accepted');
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.code, 'FORBIDDEN');
    assert.deepEqual(afterDenied, before, 'an outsider cannot settle or modify a proposal');
  });
});
