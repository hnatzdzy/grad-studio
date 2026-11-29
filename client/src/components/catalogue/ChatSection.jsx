import { Link } from 'react-router';

// The chat card of the home page, kept for its design (export: ChatSection). F1 has no
// chat yet: one static greeting from the studio, no input, no timer, no automatic reply,
// and a link that works today. F3 replaces the inside with the customer chat API.
export default function ChatSection() {
  return (
    <section id="chat" className="f1-chat" aria-labelledby="f1-chat-title">
      <div className="f1-wrap f1-chat-grid">
        <div className="f1-chat-intro">
          <p className="f1-eyebrow">Tư vấn</p>
          <h2 id="f1-chat-title" className="f1-display">
            Hỏi nhanh, <em>chốt lịch</em> rõ ràng
          </h2>
          <p className="f1-lead">
            Studio tư vấn gói chụp, concept và lịch trống cho từng buổi chụp. Bắt đầu bằng việc xem
            gói phù hợp với bạn.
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
            <p>Xem giá, thời lượng và số ảnh chỉnh của từng gói.</p>
            <Link to="/goi" className="f1-button">
              Xem gói chụp
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
