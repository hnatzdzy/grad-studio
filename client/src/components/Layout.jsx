import { Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth.js';
import StudioHeader from './StudioHeader.jsx';
import StudioFooter from './StudioFooter.jsx';
import './studio-chrome.css';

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
      />
      <main className="container site-main">
        <Outlet />
      </main>
      <StudioFooter />
    </>
  );
}
