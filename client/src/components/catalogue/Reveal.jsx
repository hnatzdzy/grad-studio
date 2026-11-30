import { useInView } from '../../hooks/useInView.js';

// A block that rises 24 px and fades in once it is scrolled into view (export: Reveal).
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const { ref, inView } = useInView();
  return (
    <Tag
      ref={ref}
      className={`f1-reveal${inView ? ' is-in' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--f1-delay': `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
