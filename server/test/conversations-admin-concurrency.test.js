import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

let db;
let requests;
let server;
let pauseNextProposalRead = false;
const reached = Promise.withResolvers();
const resume = Promise.withResolvers();
const path = '/api/admin/conversations/conv-linh-pending';

before(async () => {
  db = await seededTestDb();
  requests = new pg.Pool({ ...db.options, max: 4 });
  requests.on('connect', (client) => {
    const query = client.query.bind(client);
    // Pause only the first armed SELECT, after PostgreSQL has returned the actual rows.
    // Other queries, including the concurrent POST's transaction, use PostgreSQL normally.
    client.query = (...args) => {
      const result = query(...args);
      if (
        pauseNextProposalRead &&
        args[0] === 'SELECT * FROM proposals WHERE conversation_id=$1' &&
        args[1]?.[0] === 'conv-linh-pending'
      ) {
        pauseNextProposalRead = false;
        return result.then(async (rows) => {
          reached.resolve();
          await resume.promise;
          return rows;
        });
      }
      return result;
    };
  });
  server = await startTestServer({ db: requests });
});
after(async () => {
  resume.resolve();
  await server?.close();
  await requests?.end();
  await db?.end();
});

test(
  'F4 concurrent proposal creation leaves detail history in one consistent snapshot',
  { timeout: 15000 },
  async () => {
    const token = tokenFor('thao');
    const initial = await server.request('GET', path, { token });
    assert.equal(initial.status, 200, initial.text);

    pauseNextProposalRead = true;
    const reading = server.request('GET', path, { token });
    let posted;
    try {
      await Promise.race([
        reached.promise,
        reading.then(() => {
          throw new Error('GET finished before reaching the proposal SELECT checkpoint');
        }),
      ]);
      posted = await server.request('POST', path + '/proposals', {
        token,
        body: {
          packageId: 'pkg-tot-nghiep-premium',
          items: [
            {
              label: 'Trang điểm',
              resources: ['staff:mai'],
              start: '2026-10-26T13:00:00+07:00',
              end: '2026-10-26T14:00:00+07:00',
            },
            {
              label: 'Chụp ảnh',
              resources: ['staff:tuan', 'room:phong-b'],
              start: '2026-10-26T14:00:00+07:00',
              end: '2026-10-26T16:00:00+07:00',
            },
          ],
        },
      });
      assert.equal(posted.status, 201, posted.text);
    } finally {
      resume.resolve();
    }
    const during = await reading;
    assert.equal(during.status, 200, during.text);
    assert.deepEqual(during.body, initial.body, 'the in-flight read retains its pre-POST snapshot');
    const reloaded = await server.request('GET', path, { token });
    assert.equal(reloaded.status, 200, reloaded.text);
    assert.deepEqual(reloaded.body, posted.body, 'the next read includes the committed proposal');
    assert.deepEqual(
      reloaded.body.conversation.messages.slice(0, -1),
      initial.body.conversation.messages,
      'all earlier history is retained',
    );
    const latest = reloaded.body.conversation.messages.at(-1);
    assert.equal(latest.kind, 'proposal');
    assert.equal(latest.proposalId, reloaded.body.conversation.currentProposal.proposalId);
    assert.equal(
      reloaded.body.conversation.messages.length,
      initial.body.conversation.messages.length + 1,
    );
  },
);
