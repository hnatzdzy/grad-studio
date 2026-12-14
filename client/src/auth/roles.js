// Navigation destinations and labels stay independent of the post-login landing page.
export const ROLE_HOME = {
  customer: '/lich-chup',
  admin: '/admin/hoi-thoai',
  staff: '/staff/viec-cua-toi',
  superadmin: '/he-thong/tai-khoan',
};

export const ROLE_HOME_LABEL = {
  customer: 'Lịch chụp của tôi',
  admin: 'Hội thoại',
  staff: 'Việc của tôi',
  superadmin: 'Tài khoản Admin',
};

// The caller passes the result of safeNext. URL normalization can leave a leading
// double slash after resolving dot segments, which must not become a new host.
export function signInDestination(role, next) {
  if (next?.startsWith('/') && !next.startsWith('//')) return next;
  return role === 'customer' ? '/' : ROLE_HOME[role];
}
