import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { startTestServer, tokenFor } from './helpers/index.js';

describe('S1 malformed URL decoding', () => {
  let server;
  before(async () => {
    server = await startTestServer({
      mount(app) {
        app.get('/api/_decode/:value', (req, res) => res.json({ value: req.params.value }));
        app.get('/api/_unexpected-uri', () => {
          throw new URIError('private application failure');
        });
        app.get('/api/_unexpected-status', () => {
          throw Object.assign(new Error('private application failure'), { status: 400 });
        });
      },
    });
  });
  after(() => server.close());

  // Send the path as bytes without URL normalization by the fetch helper.
  async function read(path) {
    return new Promise((resolve, reject) => {
      const base = new URL(server.url);
      const req = request(
        {
          hostname: base.hostname,
          port: base.port,
          path,
          headers: { Authorization: `Bearer ${tokenFor('linh')}` },
        },
        (res) => {
          let text = '';
          res.setEncoding('utf8');
          res.on('data', (chunk) => (text += chunk));
          res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(text) }));
        },
      );
      req.on('error', reject);
      req.end();
    });
  }

  for (const value of ['%ZZ', '%', '%E0%A4%A', '%FF']) {
    test(`S1 undecodable route parameter ${value} returns 400 VALIDATION_FAILED, never 500`, async () => {
      const control = await read('/api/_decode/hello%20world');
      assert.equal(control.status, 200);
      assert.deepEqual(control.body, { value: 'hello world' });
      const loggedBefore = server.errors.length;
      for (const path of [`/api/_decode/${value}`, `/api/bookings/${value}`]) {
        const result = await read(path);
        assert.equal(result.status, 400, path);
        assert.equal(result.body.error.code, 'VALIDATION_FAILED');
        assert.equal(typeof result.body.error.message, 'string');
        assert.ok(result.body.error.message.length > 0);
        assert.doesNotMatch(JSON.stringify(result.body), /URIError|Failed to decode|stack/);
      }
      assert.equal(server.errors.length, loggedBefore, 'bad input is not logged as a server crash');
    });
  }

  test('S1 application URIError and arbitrary status properties remain logged 500 INTERNAL', async () => {
    const loggedBefore = server.errors.length;
    for (const path of ['/api/_unexpected-uri', '/api/_unexpected-status']) {
      const result = await read(path);
      assert.equal(result.status, 500);
      assert.equal(result.body.error.code, 'INTERNAL');
      assert.doesNotMatch(JSON.stringify(result.body), /private application failure|stack/);
    }
    assert.equal(server.errors.length, loggedBefore + 2);
  });
});
