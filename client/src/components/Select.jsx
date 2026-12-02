import { Children, useEffect, useId, useRef, useState } from 'react';
import './select.css';

// Controlled, single-value select. Labels and options follow the native select API.
export default function Select({
  id,
  value,
  onChange,
  disabled = false,
  children,
  required,
  ...props
}) {
  const generatedId = useId();
  const listId = generatedId + '-options';
  const root = useRef(null);
  const trigger = useRef(null);
  const search = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(null);
  const options = Children.toArray(children).map((child) => ({
    value: String(child.props.value ?? child.props.children),
    label: child.props.children,
    disabled: child.props.disabled,
  }));
  const selected = options.findIndex((option) => option.value === String(value));
  const focused = active ?? selected;
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (open && focused >= 0)
      document.getElementById(listId + '-' + focused)?.scrollIntoView({ block: 'nearest' });
  }, [open, focused, listId]);
  function choose(index) {
    if (!options[index] || options[index].disabled) return;
    onChange?.({ target: { value: options[index].value, id, name: props.name } });
    setOpen(false);
    trigger.current?.focus();
  }
  function keyDown(event) {
    if (trigger.current?.matches(':disabled')) return;
    const enabled = options
      .map((option, index) => (option.disabled ? -1 : index))
      .filter((index) => index >= 0);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const offset = event.key === 'ArrowUp' ? -1 : 1;
      const position = enabled.indexOf(focused);
      const next =
        event.key === 'Home'
          ? enabled[0]
          : event.key === 'End'
            ? enabled.at(-1)
            : enabled[(position + offset + enabled.length) % enabled.length];
      setActive(next ?? null);
      setOpen(true);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) choose(focused);
      else {
        setActive(selected);
        setOpen(true);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Tab') setOpen(false);
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      search.current = {
        text:
          (now - search.current.at < 700 ? search.current.text : '') +
          event.key.toLocaleLowerCase('vi'),
        at: now,
      };
      const index = options.findIndex(
        (option) =>
          !option.disabled &&
          String(option.label).toLocaleLowerCase('vi').startsWith(search.current.text),
      );
      if (index >= 0) {
        event.preventDefault();
        setActive(index);
        setOpen(true);
      }
    }
  }
  return (
    <div
      className="studio-select"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        {...props}
        ref={trigger}
        type="button"
        id={id ?? generatedId}
        role="combobox"
        disabled={disabled}
        aria-required={required || undefined}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-haspopup="listbox"
        aria-activedescendant={open && focused >= 0 ? listId + '-' + focused : undefined}
        onKeyDown={keyDown}
        onClick={() => {
          setActive(selected);
          setOpen(!open);
        }}
      >
        <span>{options[selected]?.label ?? 'Chọn…'}</span>
        <span className="studio-select-arrow" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-labelledby={id ?? generatedId}
          className="studio-select-menu"
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              id={listId + '-' + index}
              role="option"
              aria-selected={index === selected}
              aria-disabled={option.disabled || undefined}
              data-active={index === focused ? 'true' : undefined}
              onPointerMove={() => setActive(index)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {index === selected && <span aria-hidden="true">✓</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
