import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL } from 'node:url';
import { authLink, safeNext } from '../src/auth/authForm.js';
import * as roles from '../src/auth/roles.js';

test('Customer sign-in opens the homepage and the schedule link still opens bookings', () => {
  assert.equal(roles.ROLE_HOME.customer, '/lich-chup');
  assert.equal(roles.signInDestination('customer', null), '/');
});

test('The three studio roles keep their original landing pages', () => {
  assert.equal(roles.signInDestination('admin', null), '/admin/hoi-thoai');
  assert.equal(roles.signInDestination('staff', null), '/staff/viec-cua-toi');
  assert.equal(roles.signInDestination('superadmin', null), '/he-thong/tai-khoan');
});

test('Registration and login preserve a local return path and reject unsafe targets', () => {
  const origin = 'http://localhost:5197';
  globalThis.window = { location: { origin } };
  try {
    const next = '/yeu-cau?packageId=abc&message=a%26b#details';
    const link = new URL(authLink('/dang-nhap', next), origin);
    assert.equal(
      roles.signInDestination('customer', safeNext(link.searchParams.get('next'))),
      next,
    );
    for (const value of [
      'https://example.org',
      '//example.org',
      '/x/..//example.org',
      '/dang-nhap',
      '/dang-ky',
    ]) {
      assert.equal(roles.signInDestination('customer', safeNext(value)), '/', value);
    }
  } finally {
    delete globalThis.window;
  }
});
