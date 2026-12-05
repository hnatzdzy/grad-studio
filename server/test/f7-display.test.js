import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7 } from './helpers/f7.js';

const f = useF7();
test('F7 public booking keeps the makeup snapshot and resolves resource names for its existing screens', async () => {
  const res = await f.read('/api/bookings/GS-1024');
  assert.equal(res.status, 200);
  assert.equal(res.body.booking.makeupRequired, true);
  assert.equal(res.body.booking.resourceDetails.find((r) => r.id === 'staff:mai').name, 'Mai');
  assert.equal(
    res.body.booking.resourceDetails.find((r) => r.id === 'room:phong-b').name,
    'Phòng B',
  );
});

test('F7 public progress reflects persisted job states and preview counts rather than guessing from dates', async () => {
  const waiting = await f.read('/api/bookings/GS-1024');
  const booked = await f.read('/api/bookings/GS-1020');
  assert.equal(waiting.status, 200);
  assert.equal(booked.status, 200);
  assert.equal(waiting.body.booking.progress.shootStatus, null);
  assert.equal(booked.body.booking.progress.shootStatus, 'Hoàn thành');
  assert.equal(booked.body.booking.progress.previewsUploaded, true);
});
