import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext.jsx';
import RequireRole from './auth/RequireRole.jsx';
import ConversationsPage from './pages/admin/ConversationsPage.jsx';
import BookingListPage from './pages/admin/BookingListPage.jsx';
import AdminBookingDetailPage from './pages/admin/BookingDetailPage.jsx';
import AdminAccountsPage from './pages/superadmin/AdminAccountsPage.jsx';
import SettingsPage from './pages/superadmin/SettingsPage.jsx';
import Layout from './components/Layout.jsx';
import PublicLayout from './components/public/PublicLayout.jsx';
import ScrollManager from './components/ScrollManager.jsx';
import RoleHome from './components/RoleHome.jsx';
import PublicHome from './pages/public/PublicHome.jsx';
import PackagesPage from './pages/public/PackagesPage.jsx';
import PackageDetailPage from './pages/public/PackageDetailPage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import RegisterPage from './pages/public/RegisterPage.jsx';
import ChatPage from './pages/customer/ChatPage.jsx';
import BookingRequestPage from './pages/customer/BookingRequestPage.jsx';
import ChoosePhotosPage from './pages/customer/ChoosePhotosPage.jsx';
import ReceivePhotosPage from './pages/customer/ReceivePhotosPage.jsx';
import MyBookingsPage from './pages/customer/MyBookingsPage.jsx';
import BookingDetailPage from './pages/customer/BookingDetailPage.jsx';
import RemindersPage from './pages/customer/RemindersPage.jsx';
import TestPaymentPage, { PaymentResultPage } from './pages/customer/TestPaymentPage.jsx';

import MyWorkPage from './pages/staff/MyWorkPage.jsx';
import PhotoWorkPage from './pages/staff/PhotoWorkPage.jsx';
import JobDetailPage from './pages/staff/JobDetailPage.jsx';
import PreviewUploadPage from './pages/staff/PreviewUploadPage.jsx';
import NotFound from './pages/NotFound.jsx';

function CustomerF7({ children }) {
  return (
    <div className="cu f7">
      <RequireRole roles={['customer']}>{children}</RequireRole>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollManager />
        <Routes>
          <Route path="dang-nhap" element={<LoginPage />} />
          <Route path="dang-ky" element={<RegisterPage />} />
          {/* F1 catalogue pages, the F3 customer chat and booking request, and the F9
              photo choice and delivery of one booking: the prototype's header and footer
              (PublicLayout). /chat, /yeu-cau, /chon-anh/:code and /nhan-anh/:code are for a
              customer; the .cu wrapper also frames the guard's own screens. */}
          <Route element={<PublicLayout />}>
            <Route index element={<PublicHome />} />
            <Route path="goi" element={<PackagesPage />} />
            <Route path="goi/:packageId" element={<PackageDetailPage />} />
            <Route
              path="lich-chup"
              element={
                <CustomerF7>
                  <MyBookingsPage />
                </CustomerF7>
              }
            />
            <Route
              path="lich-chup/:code"
              element={
                <CustomerF7>
                  <BookingDetailPage />
                </CustomerF7>
              }
            />
            <Route
              path="thong-bao"
              element={
                <CustomerF7>
                  <RemindersPage />
                </CustomerF7>
              }
            />
            <Route
              path="thanh-toan-thu/:id?"
              element={
                <CustomerF7>
                  <TestPaymentPage />
                </CustomerF7>
              }
            />
            <Route
              path="ket-qua-thanh-toan/:id?"
              element={
                <CustomerF7>
                  <PaymentResultPage />
                </CustomerF7>
              }
            />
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
            <Route
              path="khach-hang"
              element={
                <RequireRole roles={['customer']}>
                  <Navigate to="/lich-chup" replace />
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
              path="admin/booking"
              element={
                <RequireRole roles={['admin']}>
                  <BookingListPage />
                </RequireRole>
              }
            />
            <Route
              path="admin/booking/:code"
              element={
                <RequireRole roles={['admin']}>
                  <AdminBookingDetailPage />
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
                  <Navigate to="/staff/viec-cua-toi" replace />
                </RequireRole>
              }
            />
            <Route
              path="staff/viec-cua-toi"
              element={
                <RequireRole roles={['staff']}>
                  <MyWorkPage />
                </RequireRole>
              }
            />
            <Route
              path="staff/cong-viec/:jobId"
              element={
                <RequireRole roles={['staff']}>
                  <JobDetailPage />
                </RequireRole>
              }
            />
            <Route
              path="staff/anh"
              element={
                <RequireRole roles={['staff']}>
                  <PhotoWorkPage />
                </RequireRole>
              }
            />
            <Route
              path="staff/anh-xem-truoc/:jobId"
              element={
                <RequireRole roles={['staff']}>
                  <PreviewUploadPage />
                </RequireRole>
              }
            />
            <Route path="he-thong" element={<Navigate to="/he-thong/tai-khoan" replace />} />
            <Route
              path="he-thong/tai-khoan"
              element={
                <RequireRole roles={['superadmin']}>
                  <AdminAccountsPage />
                </RequireRole>
              }
            />
            <Route
              path="he-thong/cai-dat"
              element={
                <RequireRole roles={['superadmin']}>
                  <SettingsPage />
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
