import { Link } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { offersCustomerChat } from '../customer/customerAccess.js';

// The chat card of the home page, kept for its design (export: ChatSection). It stays a
// static introduction: one greeting from the studio, no input, no timer, no automatic
// reply and no conversation data. The customer's real chat is /chat (F3): a signed-out
// visitor or a customer gets Chat với studio (the guard of /chat asks a visitor to sign
// in and comes back); another role keeps the way to the packages.
export default function ChatSection() {
  const auth = useAuth();
  const chat = offersCustomerChat(auth);
  const signedIn = auth.status === 'signedIn';
  return (
    <section id="chat" className="f1-chat" aria-labelledby="f1-chat-title">
      <div className="f1-wrap f1-chat-grid">
        <div className="f1-chat-intro">
          <p className="f1-eyebrow">Tư vấn</p>
          <h2 id="f1-chat-title" className="f1-display">
            Hỏi nhanh, <em>chốt lịch</em> rõ ràng
          </h2>
          <p className="f1-lead">
            {chat
              ? 'Nhắn trực tiếp cho studio về gói chụp, concept và lịch trống. Mọi tin nhắn đều lưu trong tài khoản của bạn.'
              : 'Studio tư vấn gói chụp, concept và lịch trống cho từng buổi chụp. Bắt đầu bằng việc xem gói phù hợp với bạn.'}
          </p>
        </div>

        <div className="f1-chat-card">
          <div className="f1-chat-head">
            <span className="f1-avatar" aria-hidden="true">
              G
            </span>
            <div>
              <p className="f1-chat-name">GradStudio</p>
              <p className="f1-chat-sub">Studio ảnh tốt nghiệp</p>
            </div>
          </div>
          <div className="f1-chat-body">
            <p className="f1-bubble">
              Chào bạn! GradStudio tư vấn gói chụp, concept và lịch trống. Bạn xem trước các gói,
              giá và số ảnh chỉnh để chọn buổi chụp phù hợp nhé.
            </p>
          </div>
          <div className="f1-chat-foot">
            {chat ? (
              <>
                <p>
                  {signedIn
                    ? 'Nhắn studio và nhận trả lời ngay trong tài khoản của bạn.'
                    : 'Đăng nhập để nhắn tin và nhận trả lời từ studio.'}
                </p>
                <Link to="/chat" className="f1-button">
                  Chat với studio
                </Link>
              </>
            ) : (
              <>
                <p>Xem giá, thời lượng và số ảnh chỉnh của từng gói.</p>
                <Link to="/goi" className="f1-button">
                  Xem gói chụp
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
