// V6 technical checks of G1–G11 against the API on one fresh seed, in order, as one walk.
// Run inside the marking network: node g-api.mjs http://gs-v6f-api:3001
import console from 'node:console';
import process from 'node:process';
const { fetch } = globalThis;
const base = process.argv[2];
const results = [];
const tokens = {};
async function call(who, method, path, body) {
  const headers = { Accept: 'application/json' };
  if (who) headers.Authorization = 'Bearer ' + tokens[who];
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON: keep the text only
  }
  return { status: res.status, json, type: res.headers.get('content-type') };
}
function check(step, what, ok, detail = '') {
  results.push({ step, what, ok: !!ok, detail });
  console.info(`${ok ? 'PASS' : 'FAIL'} ${step} ${what}${detail ? ' — ' + detail : ''}`);
}
const at = (d, h1, h2) => [`2026-10-${d}T${h1}:00+07:00`, `2026-10-${d}T${h2}:00+07:00`];

// G1 visitor
let r = await call(null, 'GET', '/api/catalogue');
check('G1', 'catalogue without sign-in', r.status === 200 && r.json, `status ${r.status}`);
r = await call(null, 'GET', '/api/catalogue/packages/pkg-tot-nghiep-premium');
check(
  'G1',
  'Gói Tốt nghiệp Premium detail',
  r.status === 200,
  `status ${r.status}, ${JSON.stringify(r.json?.package?.price ?? r.json?.price ?? '')}`,
);
r = await call(null, 'GET', '/api/reviews');
check('G1', 'public reviews', r.status === 200, `status ${r.status}`);

// G2 every demo account signs in and gets its role
for (const [name, role] of [
  ['linh', 'customer'],
  ['customer2', 'customer'],
  ['an', 'customer'],
  ['thao', 'admin'],
  ['tuan', 'staff'],
  ['mai', 'staff'],
  ['staff3', 'staff'],
  ['superadmin', 'superadmin'],
]) {
  const login = await call(null, 'POST', '/api/auth/login', {
    email: `${name}@gradstudio.test`,
    password: 'demo1234',
  });
  tokens[name] = login.json?.token;
  const me = await call(name, 'GET', '/api/auth/me');
  const got = me.json?.user?.role ?? me.json?.role;
  check(
    'G2',
    `${name} signs in as ${role}`,
    login.status === 200 && got === role,
    `login ${login.status}, me ${me.status} ${got}`,
  );
}
r = await call(null, 'POST', '/api/auth/login', {
  email: 'linh@gradstudio.test',
  password: 'wrong-pass',
});
check('G2', 'wrong password refused', r.status === 401, `status ${r.status}`);

// G3 customer conversations
r = await call('linh', 'GET', '/api/conversations');
check(
  'G3',
  "Linh's conversations",
  r.status === 200,
  `status ${r.status}, ${r.json?.conversations?.length ?? '?'} conversations`,
);

// G4 Admin conversation list with statuses
r = await call('thao', 'GET', '/api/admin/conversations');
const statuses = [...new Set((r.json?.conversations ?? []).map((c) => c.status))];
check(
  'G4',
  'Admin conversation list with statuses',
  r.status === 200 && statuses.length > 0,
  statuses.join(', '),
);

// G5 clash check in words, with a free time
const [m1, m2] = at(24, '09', '10');
const [s1, s2] = at(24, '10', '12');
r = await call('thao', 'POST', '/api/availability/check', {
  items: [
    { resources: ['staff:mai'], start: m1, end: m2 },
    { resources: ['staff:tuan', 'room:phong-b'], start: s1, end: s2 },
  ],
});
const words = JSON.stringify(r.json);
check(
  'G5',
  '09:00 clashes with Mai 08:00–12:00, in words',
  r.status === 200 && /Mai/.test(words) && /08:00/.test(words),
  words.slice(0, 220),
);

// G6 no booking before agreement, then agreement, then the booking
const create = {
  conversationId: 'conv-linh-pending',
  assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
};
r = await call('thao', 'POST', '/api/admin/bookings', create);
check(
  'G6',
  'Tạo booking refused before agreement',
  r.status === 409,
  `${r.status} ${r.json?.error?.code} ${r.json?.error?.message ?? ''}`,
);
r = await call('linh', 'POST', '/api/conversations/conv-linh-pending/proposal-answers', {
  proposalId: 'prop-linh-pending',
  decision: 'accepted',
});
check('G6', 'Linh accepts the proposed time', r.status === 201, `status ${r.status}`);
r = await call('thao', 'POST', '/api/admin/bookings', create);
const newCode = r.json?.booking?.code;
check(
  'G6',
  'booking created as Chờ cọc 30%, linked to the conversation',
  r.status === 201 && r.json?.booking?.status === 'Chờ cọc 30%',
  `${r.status} ${newCode} ${r.json?.booking?.status}`,
);

// G7 customer bookings, deposit attempt through VNPay, reminders
r = await call('linh', 'GET', '/api/bookings/GS-1024');
const b = r.json?.booking;
check(
  'G7',
  'GS-1024: price, 30% deposit, remainder',
  r.status === 200 && b?.price === 1800000 && b?.deposit === 540000 && b?.remaining === 1260000,
  `${b?.status} ${b?.price}/${b?.deposit}/${b?.remaining}`,
);
r = await call('linh', 'GET', '/api/payments/providers');
check('G7', 'payment providers listed', r.status === 200, JSON.stringify(r.json).slice(0, 160));
r = await call('linh', 'GET', '/api/reminders');
check(
  'G7',
  "Linh's reminders with e-mail status",
  r.status === 200,
  `${r.json?.reminders?.length ?? '?'} reminders`,
);

// G8 staff work
r = await call('tuan', 'GET', '/api/staff/jobs');
check(
  'G8',
  "Tuấn's jobs",
  r.status === 200 && (r.json?.jobs?.length ?? 0) > 0,
  `${r.json?.jobs?.length ?? '?'} jobs`,
);
r = await call('staff3', 'GET', '/api/staff/jobs/job-GS-1020-shoot');
check(
  'G8',
  "staff3 cannot open another assignee's job",
  r.status === 404 || r.status === 403,
  `status ${r.status}`,
);

// G9 gallery
r = await call('linh', 'GET', '/api/bookings/GS-1020/gallery');
check(
  'G9',
  'GS-1020 gallery with its limit',
  r.status === 200,
  `status ${r.status}, limit ${JSON.stringify(r.json?.gallery?.limit ?? r.json?.limit ?? r.json?.maxPhotos ?? '')}`,
);
r = await call('customer2', 'GET', '/api/bookings/GS-1020/gallery');
check(
  'G9',
  "customer2 cannot read Linh's gallery",
  r.status === 404 || r.status === 403,
  `status ${r.status}`,
);

// G10 Admin bookings with payment status
r = await call('thao', 'GET', '/api/admin/bookings');
check(
  'G10',
  'Admin booking list',
  r.status === 200 && (r.json?.bookings?.length ?? 0) > 0,
  `${r.json?.bookings?.length ?? '?'} bookings`,
);

// G11 Superadmin
r = await call('superadmin', 'GET', '/api/admin/accounts');
check('G11', 'Admin accounts list', r.status === 200, `status ${r.status}`);
r = await call('superadmin', 'GET', '/api/admin/settings');
check(
  'G11',
  'settings: opening hours and reminder lead',
  r.status === 200,
  JSON.stringify(r.json).slice(0, 160),
);
r = await call('thao', 'GET', '/api/admin/settings');
check(
  'G11',
  'an Admin cannot read the Superadmin settings',
  r.status === 403,
  `status ${r.status}`,
);

const failed = results.filter((x) => !x.ok).length;
console.info(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
