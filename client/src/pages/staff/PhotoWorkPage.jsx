import { listStaffJobs } from '../../api/staffJobs.js';
import AsyncView from '../../components/AsyncView.jsx';
import { useStaffData } from '../../components/staff/useStaffData.js';
import { PhotoWorkList, StaffFrame } from '../../components/staff/StaffParts.jsx';

export default function PhotoWorkPage() {
  const state = useStaffData(listStaffJobs);
  const jobs = state.data?.jobs ?? [];
  return (
    <StaffFrame
      title="Ảnh"
      description="Mở việc chụp để xem và đăng ảnh xem trước, hoặc mở việc chỉnh ảnh được giao."
    >
      <AsyncView {...state} onRetry={state.reload} loadingMessage="Đang tải việc ảnh…">
        <PhotoWorkList jobs={jobs} />
      </AsyncView>
    </StaffFrame>
  );
}
