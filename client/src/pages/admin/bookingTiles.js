// The three summary tiles of the booking list. Each rule reads the booking's status and the
// progress of its shoot job from the API, never the date of the appointment or of this
// machine, so a booking that has not been shot is never counted as shot. The same rule counts
// a tile and filters the list when the tile is pressed.
const booked = (b) => b.status === 'Đã đặt lịch';
const shot = (b) => b.progress?.shootStatus === 'Hoàn thành';

export const tileRules = {
  upcoming: (b) => booked(b) && !shot(b),
  waiting: (b) => b.status === 'Chờ cọc 30%',
  processing: (b) => booked(b) && shot(b),
};
