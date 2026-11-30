import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext.jsx';
import { ROLE_HOME } from './auth/roles.js';
import RequireRole from './auth/RequireRole.jsx';
import ConversationsPage from './pages/admin/ConversationsPage.jsx';
import Layout from './components/Layout.jsx';
import PublicLayout from './components/public/PublicLayout.jsx';
import ScrollManager from './components/ScrollManager.jsx';
import RoleHome from './components/RoleHome.jsx';
import PublicHome from './pages/public/PublicHome.jsx';
import PackagesPage from './pages/public/PackagesPage.jsx';
import PackageDetailPage from './pages/public/PackageDetailPage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import ChatPage from './pages/customer/ChatPage.jsx';
import BookingRequestPage from './pages/customer/BookingRequestPage.jsx';
import ChoosePhotosPage from './pages/customer/ChoosePhotosPage.jsx';
import ReceivePhotosPage from './pages/customer/ReceivePhotosPage.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollManager />
        <Routes>
          {/* F1 catalogue pages, the F3 customer chat and booking request, and the F9
              photo choice and delivery of one booking: the prototype's header and footer
              (PublicLayout). /chat, /yeu-cau, /chon-anh/:code and /nhan-anh/:code are for a
              customer; the .cu wrapper also frames the guard's own screens. */}
          <Route element={<PublicLayout />}>
            <Route index element={<PublicHome />} />
            <Route path="goi" element={<PackagesPage />} />
            <Route path="goi/:packageId" element={<PackageDetailPage />} />
            <Route
              path="chat"
              element={
                <div className="cu">
                  <RequireRole roles={['customer']}>
                    <ChatPage />
                  </RequireRole>
                </div>
              }
            />
            <Route
              path="yeu-cau"
              element={
                <div className="cu">
                  <RequireRole roles={['customer']}>
                    <BookingRequestPage />
                  </RequireRole>
                </div>
              }
            />
            <Route
              path="chon-anh/:code"
              element={
                <div className="cu">
                  <RequireRole roles={['customer']}>
                    <ChoosePhotosPage />
                  </RequireRole>
                </div>
              }
            />
            <Route
              path="nhan-anh/:code"
              element={
                <div className="cu">
                  <RequireRole roles={['customer']}>
                    <ReceivePhotosPage />
                  </RequireRole>
                </div>
              }
            />
          </Route>
          <Route element={<Layout />}>
            <Route path="dang-nhap" element={<LoginPage />} />
            {/* The customer's former placeholder home: still guarded, then replaced by
                Tin nhắn (/chat), so an old link or ?next=/khach-hang still lands. */}
            <Route
              path="khach-hang"
              element={
                <RequireRole roles={['customer']}>
                  <Navigate to={ROLE_HOME.customer} replace />
                </RequireRole>
              }
            />
            <Route
              path="admin/hoi-thoai"
              element={
                <RequireRole roles={['admin']}>
                  <ConversationsPage />
                </RequireRole>
              }
            />
            <Route
              path="quan-tri"
              element={
                <RequireRole roles={['admin']}>
                  <RoleHome title="Trang quản trị" />
                </RequireRole>
              }
            />
            <Route
              path="nhan-vien"
              element={
                <RequireRole roles={['staff']}>
                  <RoleHome title="Việc của tôi" />
                </RequireRole>
              }
            />
            <Route
              path="he-thong"
              element={
                <RequireRole roles={['superadmin']}>
                  <RoleHome title="Quản trị hệ thống" />
                </RequireRole>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
