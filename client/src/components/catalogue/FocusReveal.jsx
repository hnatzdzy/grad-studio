import { Children, cloneElement, isValidElement } from 'react';
import { useInView } from '../../hooks/useInView.js';

// Words come into focus like a lens: blurred, faded and scaled 1.06 at first, then sharp,
// one after another (export: FocusReveal). Spaces stay text, so the heading reads whole.
// Under reduced motion the words are shown at once.
export default function FocusReveal({
  as: Tag = 'h2',
  id,
  lines,
  className = '',
  delay = 0,
  step = 90,
}) {
  const { ref, inView, reduced } = useInView(0.3);
  let count = 0;

  const word = (text) => {
    const index = count++;
    if (reduced) return text;
    return (
      <span
        key={`w${index}`}
        className="f1-focus-word"
        style={{ '--f1-delay': `${delay + index * step}ms` }}
      >
        {text}
      </span>
    );
  };

  const split = (node) => {
    if (typeof node === 'string') {
      return node
        .split(/(\s+)/)
        .map((part) => (part === '' || /^\s+$/.test(part) ? part : word(part)));
    }
    if (Array.isArray(node)) return node.map(split);
    if (isValidElement(node) && node.props.children !== undefined) {
      return cloneElement(
        node,
        undefined,
        ...Children.toArray(split(Children.toArray(node.props.children))),
      );
    }
    return node;
  };

  return (
    <Tag ref={ref} id={id} className={`f1-focus${inView ? ' is-in' : ''} ${className}`}>
      {lines.map((line, i) => (
        <span key={i} className="f1-focus-line">
          {split(line)}
          {/* A space between lines, so the heading's text reads "ngày ra trường". */}
          {i < lines.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  );
}
