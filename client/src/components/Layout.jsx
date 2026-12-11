import { useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import StudioHeader from './StudioHeader.jsx';
import StudioFooter from './StudioFooter.jsx';
import './studio-chrome.css';

// The layout of sign-in, the role homes, Admin and the not-found screen: the shared
// StudioHeader with the navigation of the signed-in role, the main landmark, and the
// StudioFooter. The F1 catalogue pages (/, /goi, /goi/:packageId) use
// components/public/PublicLayout.jsx instead.
export default function Layout() {
  const { signOut, status, user } = useAuth();
  // The pathname-keyed header remounts after following a notice; feedback must outlive it.
  const [notificationError, setNotificationError] = useState(null);
  const main = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  function handleSignOut() {
    setNotificationError(null);
    signOut();
    navigate('/dang-nhap');
  }
  const notificationMessage =
    status === 'signedIn' && user.role === 'admin' && notificationError?.adminId === user.id
      ? notificationError.message
      : null;
  return (
    <>
      <StudioHeader
        key={pathname}
        onSignOut={handleSignOut}
        onNotificationReadError={(message) => setNotificationError({ adminId: user.id, message })}
        adminLinks={[['/admin/booking', 'Booking']]}
        superadminLinks={[['/he-thong/cai-dat', 'Cài đặt']]}
        staffLinks={[['/staff/anh', 'Ảnh']]}
      />
      <main
        className={`container site-main${pathname.startsWith('/staff/') ? ' staff-main' : ''}`}
        ref={main}
        tabIndex={-1}
      >
        {notificationMessage && (
          <div className="studio-notification-error studio-notification-error-inline" role="alert">
            <p>Chưa lưu được trạng thái đã đọc. {notificationMessage}</p>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setNotificationError(null);
                main.current?.focus();
              }}
            >
              Đóng
            </button>
          </div>
        )}
        <Outlet />
      </main>
      <StudioFooter />
    </>
  );
}
