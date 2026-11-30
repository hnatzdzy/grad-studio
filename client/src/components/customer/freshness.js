// Which of two answers about the same thread to show.
//
// The answers carry no server version, so the order is taken from when each request ran on
// this page. Every request takes a number from one counter per chat page (ChatPage's stamp)
// when it starts (`from`) and another when its answer arrives (`to`): the server read or
// wrote the thread somewhere in between. An answer is a `read` (GET) or a `write` (a POST
// that sent a message or answered a proposal).
//
// - A started after B answered (A.from > B.to): A is newer, whatever it contains. Fewer
//   messages than on screen (a restarted mock, mock `empty` mode) is still the newer state.
// - A answered before B started (A.to < B.from): A is older and never replaces B.
// - The two overlapped, so the server may have handled either first:
//   - a write is kept over a read, so the user's own message or answer never disappears
//     because a GET that was out at the same time came back after it. A later Tải tin mới
//     or reopening the thread reads everything again;
//   - between two of the same kind, the one that started later wins.
//
// The message count is not used: it was the earlier rule, and it refused the real state
// whenever the server had fewer messages than the screen.

export const versionOf = (kind, from, to) => ({ kind, from, to });

export function isNewer(next, current) {
  if (!current) return true;
  if (next.from > current.to) return true;
  if (next.to < current.from) return false;
  if (next.kind !== current.kind) return next.kind === 'write';
  return next.from > current.from;
}
