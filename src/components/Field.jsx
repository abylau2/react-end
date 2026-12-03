import { useId } from 'react';

/** Labelled input with error and hint text wired up for screen readers. */
export default function Field({ label, error, hint, as = 'input', counter, className = '', children, ...props }) {
  const id = useId();
  const Tag = as;
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${className}`}>
      <label className="field__label" htmlFor={id}>
        <span>{label}</span>
        {counter && <span className="num" style={{ color: counter.over ? 'var(--err)' : 'var(--ink-3)' }}>{counter.text}</span>}
      </label>
      {children
        ? children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })
        : <Tag id={id} className="field__input" aria-invalid={Boolean(error)} aria-describedby={describedBy} {...props} />}
      {hint && !error && <div id={`${id}-hint`} className="field__hint">{hint}</div>}
      {error && <div id={`${id}-err`} className="field__error">{error}</div>}
    </div>
  );
}
