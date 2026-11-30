import { useInView } from '../../hooks/useInView.js';
import MaskHeading from './MaskHeading.jsx';
import Reveal from './Reveal.jsx';

// Four steps; a line draws across in 2.4 s and each number fills in turn (export: Process).
const DURATION = 2400;

const Icon = ({ children }) => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const STEPS = [
  {
    title: 'Chat tư vấn',
    text: 'Nhắn studio ngay trên web để hỏi gói, concept và giá.',
    icon: (
      <>
        <path d="M27 15a10 10 0 0 1-14.6 8.9L5 26l2.2-6.3A10 10 0 1 1 27 15Z" />
        <path d="M12 14.5h8M12 18.5h5" />
      </>
    ),
  },
  {
    title: 'Chốt lịch',
    text: 'Studio kiểm tra thợ chụp, makeup, phòng rồi đề xuất lịch phù hợp cho bạn.',
    icon: (
      <>
        <rect x="5" y="7" width="22" height="20" rx="3" />
        <path d="M5 13h22M11 4v5M21 4v5M12 20l3 3 5-6" />
      </>
    ),
  },
  {
    title: 'Buổi chụp',
    text: 'Ekip chuẩn bị theo checklist của từng loại buổi chụp.',
    icon: (
      <>
        <path d="M4 11a2 2 0 0 1 2-2h4l2-3h8l2 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V11Z" />
        <circle cx="16" cy="17" r="5" />
      </>
    ),
  },
  {
    title: 'Chọn ảnh và nhận file',
    text: 'Chọn ảnh cần chỉnh trong tài khoản, nhận file khi hoàn tất.',
    icon: (
      <>
        <rect x="4" y="6" width="24" height="20" rx="3" />
        <circle cx="11" cy="13" r="2" />
        <path d="m4 22 7-6 5 4 4-3 8 6M22 5l1 0" />
      </>
    ),
  },
];

export default function Process() {
  const { ref, inView, reduced } = useInView(0.35);
  return (
    <section id="quy-trinh" className="f1-process" aria-labelledby="f1-process-title">
      <div className="f1-wrap">
        <div className="f1-center-head">
          <Reveal>
            <p className="f1-eyebrow">Quy trình</p>
          </Reveal>
          <MaskHeading
            id="f1-process-title"
            className="f1-display"
            lines={[
              'Từ một tin nhắn',
              <>
                đến <em>bộ ảnh</em> hoàn chỉnh
              </>,
            ]}
          />
        </div>
        <div ref={ref} className={`f1-steps${inView ? ' is-in' : ''}`}>
          <span className="f1-steps-track" aria-hidden="true" />
          <span className="f1-steps-line" aria-hidden="true" />
          <ol className="f1-steps-list">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                style={{ '--f1-delay': `${reduced ? 0 : (i / (STEPS.length - 1)) * DURATION}ms` }}
              >
                <span className="f1-step-icon">
                  <Icon>{step.icon}</Icon>
                </span>
                <span className="f1-step-number">{String(i + 1).padStart(2, '0')}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
