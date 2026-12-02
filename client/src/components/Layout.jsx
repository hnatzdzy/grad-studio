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
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  function handleSignOut() {
    signOut();
    navigate('/dang-nhap');
  }
  return (
    <>
      <StudioHeader
        key={pathname}
        onSignOut={handleSignOut}
        adminLinks={[
          ['/admin/hoi-thoai', 'Hội thoại'],
          ['/admin/booking', 'Booking'],
        ]}
        superadminLinks={[['/he-thong/cai-dat', 'Cài đặt']]}
        staffLinks={[['/staff/anh', 'Ảnh']]}
      />
      <main className={`container site-main${pathname.startsWith('/staff/') ? ' staff-main' : ''}`}>
        <Outlet />
      </main>
      <StudioFooter />
    </>
  );
}
