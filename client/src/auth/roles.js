// Where each role lands after sign-in, and the name of that home in the navigation.
// A customer has no home page of their own: they land on Tin nhắn (/chat, F3). The old
// /khach-hang only redirects there (App.jsx).
export const ROLE_HOME = {
  customer: '/chat',
  admin: '/quan-tri',
  staff: '/nhan-vien',
  superadmin: '/he-thong',
};

export const ROLE_HOME_LABEL = {
  customer: 'Tin nhắn',
  admin: 'Trang quản trị',
  staff: 'Việc của tôi',
  superadmin: 'Quản trị hệ thống',
};
