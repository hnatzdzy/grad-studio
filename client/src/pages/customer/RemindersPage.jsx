import { listReminders } from '../../api/customerBookings.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useBookingData } from '../../components/customer/bookings/useBookingData.js';
import { F7Frame, ReminderList } from '../../components/customer/bookings/BookingParts.jsx';

export default function RemindersPage() {
  const state = useBookingData(listReminders);
  const reminders = state.data?.reminders ?? [];
  return (
    <F7Frame
      title="Thông báo"
      description="Nhắc lịch trong tài khoản và trạng thái e-mail của bạn."
    >
      <div className="f7-grid">
        <section aria-label="Danh sách nhắc lịch">
          <h2>Nhắc lịch của bạn</h2>
          <AsyncView
            {...state}
            onRetry={state.reload}
            isEmpty={!reminders.length}
            loadingMessage="Đang tải nhắc lịch…"
            emptyMessage="Bạn chưa có nhắc lịch nào."
          >
            <ReminderList reminders={reminders} />
          </AsyncView>
        </section>
        <aside className="f7-card">
          <h2>Cách studio nhắc lịch</h2>
          <p>
            Nhắc được tạo khi booking đã được xác nhận. Thời gian gửi tính từ mốc sớm nhất thực tế
            của buổi chụp.
          </p>
          <p className="f7-small">
            Mỗi nhắc ghi thời điểm gửi, kênh và trạng thái e-mail từ studio. Thay đổi cài đặt không
            sửa thời điểm của nhắc đã tạo.
          </p>
          <p className="f7-small">
            Bạn vẫn xem được nhắc trong tài khoản khi e-mail có trạng thái Gửi lỗi.
          </p>
        </aside>
      </div>
    </F7Frame>
  );
}
