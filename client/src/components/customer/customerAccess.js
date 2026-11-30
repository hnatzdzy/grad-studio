// Whether a page may offer the customer chat and booking request (/chat, /yeu-cau).
// A signed-out visitor gets them (the guard sends them to sign-in and back); a signed-in
// Admin, staff member or superadmin does not, since those routes would only show
// "no access" to them.
export const offersCustomerChat = ({ status, user }) =>
  !(status === 'signedIn' && user?.role !== 'customer');
