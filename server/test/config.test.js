import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.js';

const complete = {
  DATABASE_URL: 'postgres://localhost/gradstudio_test',
  JWT_SECRET: randomBytes(16).toString('hex'),
};

describe('skeleton: config', () => {
  test('skeleton: loadConfig reads the variables and gives the documented defaults', () => {
    const config = loadConfig({ ...complete, PORT: '4010', APP_NOW: '2026-10-23T14:00' });
    assert.equal(config.port, 4010);
    assert.equal(config.databaseUrl, complete.DATABASE_URL);
    assert.equal(config.jwtSecret, complete.JWT_SECRET);
    assert.equal(config.appNow, '2026-10-23T14:00');
    assert.equal(loadConfig(complete).port, 3001);
    assert.equal(loadConfig(complete).appNow, null);
  });

  test('skeleton: without JWT_SECRET loadConfig stops and names the variable, with no fallback', () => {
    for (const value of [undefined, '']) {
      const env = { ...complete, JWT_SECRET: value };
      assert.throws(() => loadConfig(env), /JWT_SECRET/);
    }
  });

  test('skeleton: without DATABASE_URL loadConfig stops and names the variable', () => {
    assert.throws(() => loadConfig({ JWT_SECRET: complete.JWT_SECRET }), /DATABASE_URL/);
  });

  test('skeleton: a PORT that is not a port, or an APP_NOW that is not a time, stops the server', () => {
    assert.throws(() => loadConfig({ ...complete, PORT: 'abc' }), /PORT/);
    assert.throws(() => loadConfig({ ...complete, PORT: '70000' }), /PORT/);
    assert.throws(() => loadConfig({ ...complete, APP_NOW: 'tomorrow' }), /APP_NOW/);
  });

  test('skeleton: the server process exits with a message when JWT_SECRET is missing', () => {
    const entry = fileURLToPath(new URL('../src/index.js', import.meta.url));
    const env = { PATH: process.env.PATH, DATABASE_URL: complete.DATABASE_URL };
    const run = spawnSync(process.execPath, [entry], { env, encoding: 'utf8', timeout: 20000 });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /JWT_SECRET/);
    assert.doesNotMatch(run.stderr, /\bat\s.+:\d+:\d+/, 'a message, not a stack trace');
  });
});
