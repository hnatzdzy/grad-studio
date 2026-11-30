import { useInView } from '../../hooks/useInView.js';

// Heading whose lines slide up out of a mask, 80 ms apart (export: MaskHeading).
// The text is in the heading from the start; only its position animates.
export default function MaskHeading({ as: Tag = 'h2', id, lines, className = '', delay = 0 }) {
  const { ref, inView } = useInView(0.3);
  return (
    <Tag ref={ref} id={id} className={`f1-mask${inView ? ' is-in' : ''} ${className}`}>
      {lines.map((line, i) => (
        <span key={i} className="f1-mask-line">
          <span className="f1-mask-inner" style={{ '--f1-delay': `${delay + i * 80}ms` }}>
            {line}
            {i < lines.length - 1 && ' '}
          </span>
        </span>
      ))}
    </Tag>
  );
}
