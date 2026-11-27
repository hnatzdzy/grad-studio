import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext.jsx';
import RequireRole from './auth/RequireRole.jsx';
import ConversationsPage from './pages/admin/ConversationsPage.jsx';
import BookingListPage, { BookingDetailPending } from './pages/admin/BookingListPage.jsx';
import Layout from './components/Layout.jsx';
import RoleHome from './components/RoleHome.jsx';
import PublicHome from './pages/public/PublicHome.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<PublicHome />} />
            <Route path="dang-nhap" element={<LoginPage />} />
            <Route
              path="khach-hang"
              element={
                <RequireRole roles={['customer']}>
                  <RoleHome title="Trang của tôi" />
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
                  <BookingDetailPending />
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
