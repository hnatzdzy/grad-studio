import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { AppError } from '../src/errors.js';
import { assertTransition, bookingFacts } from '../src/services/transitions.js';
import { seededTestDb, setBookingState } from './helpers/index.js';

const booked = {
  status: 'Đã đặt lịch',
  depositPaid: true,
  shootDone: false,
  photosChosen: false,
  remainingPaid: false,
  finalLink: null,
};

function refused(booking, action, message) {
  assert.throws(
    () => assertTransition(booking, action),
    (err) =>
      err instanceof AppError &&
      err.status === 409 &&
      err.code === 'INVALID_STATUS' &&
      (message === undefined || err.message === message),
    `${action} from ${JSON.stringify(booking)}`,
  );
}

describe('transitions', () => {
  test('transitions: every allowed step passes', () => {
    assertTransition({ ...booked, status: 'Chờ cọc 30%', depositPaid: false }, 'deposit');
    assertTransition({ ...booked, shootDone: true, photosChosen: true }, 'pay-remaining');
    assertTransition(
      { ...booked, remainingPaid: true, finalLink: 'https://example.com/anh' },
      'receive',
    );
    for (const status of ['Chờ cọc 30%', 'Đã đặt lịch']) {
      assertTransition({ ...booked, status }, 'cancel');
      assertTransition({ ...booked, status }, 'reschedule');
    }
  });

  test('transitions: a deposit is refused unless the booking waits for one', () => {
    for (const status of ['Đã đặt lịch', 'Hoàn thành', 'Đã hủy']) {
      refused({ ...booked, status }, 'deposit', 'Booking này không còn ở trạng thái chờ cọc.');
    }
    refused(
      { ...booked, status: 'Chờ cọc 30%', depositPaid: true },
      'deposit',
      'Booking đã nhận tiền cọc. Không cần thanh toán lại.',
    );
  });

  test('transitions: the remaining 70% is refused before the shoot and the photo choice, or twice', () => {
    const notYet = 'Chưa thể thanh toán phần còn lại ở bước này.';
    refused({ ...booked, photosChosen: true }, 'pay-remaining', notYet);
    refused({ ...booked, shootDone: true }, 'pay-remaining', notYet);
    refused(
      { ...booked, shootDone: true, photosChosen: true, remainingPaid: true },
      'pay-remaining',
      notYet,
    );
    for (const status of ['Chờ cọc 30%', 'Hoàn thành', 'Đã hủy']) {
      refused({ ...booked, status, shootDone: true, photosChosen: true }, 'pay-remaining', notYet);
    }
  });

  test('transitions: Nhận ảnh is refused until everything is paid and the file link is there', () => {
    refused(
      { ...booked, finalLink: 'https://example.com/anh' },
      'receive',
      'Bạn cần thanh toán 70% trước khi nhận ảnh.',
    );
    refused({ ...booked, remainingPaid: true }, 'receive', 'Studio chưa gửi link ảnh cuối.');
    refused({ ...booked, status: 'Hoàn thành' }, 'receive', 'Bạn đã nhận ảnh cho booking này.');
    for (const status of ['Chờ cọc 30%', 'Đã hủy']) {
      refused(
        { ...booked, status, remainingPaid: true, finalLink: 'https://x.vn' },
        'receive',
        'Booking này không thể nhận ảnh.',
      );
    }
  });

  test('transitions: a finished or cancelled booking cannot be cancelled or moved', () => {
    for (const status of ['Hoàn thành', 'Đã hủy']) {
      refused({ ...booked, status }, 'cancel');
      refused({ ...booked, status }, 'reschedule');
    }
  });

  test('transitions: an unknown action is a programming error, not a 409', () => {
    assert.throws(
      () => assertTransition(booked, 'book'),
      (err) => !(err instanceof AppError),
    );
  });
});

describe('transitions: bookingFacts reads what assertTransition needs', () => {
  let db;
  before(async () => {
    db = await seededTestDb();
  });
  after(() => db.end());

  test('transitions: bookingFacts of the seeded bookings', async () => {
    assert.deepEqual(await bookingFacts({ db }, 'GS-1024'), {
      code: 'GS-1024',
      status: 'Chờ cọc 30%',
      depositPaid: false,
      shootDone: false,
      photosChosen: false,
      remainingPaid: false,
      finalLink: null,
    });
    assert.deepEqual(await bookingFacts({ db }, 'GS-1022'), {
      code: 'GS-1022',
      status: 'Đã đặt lịch',
      depositPaid: true,
      shootDone: true,
      photosChosen: true,
      remainingPaid: true,
      finalLink: null,
    });
    assert.equal(await bookingFacts({ db }, 'GS-9999'), null);
  });

  test('transitions: a booking made ready by setBookingState can be received', async () => {
    await setBookingState(db, 'GS-1020', {
      status: 'Đã đặt lịch',
      photosChosen: true,
      remainingPaid: true,
      finalLink: 'https://example.com/anh-cuoi/GS-1020',
    });
    const facts = await bookingFacts({ db }, 'GS-1020');
    assertTransition(facts, 'receive');
  });
});
