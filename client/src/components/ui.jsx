import { cloneElement, useId } from 'react';
import { initial } from '../lib/format';
import { thumb } from '../lib/img';
import { PlanGlyph } from './FloorPlan';

// Label + control, wired together by id.
export function Field({ label, hint, children, className = '' }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

// A row of choices. Single choice unless `multiple`.
export function ChipGroup({ label, options, value, onChange, multiple, plans, planSize = 36 }) {
  const id = useId();
  const isOn = (k) => (multiple ? value.includes(k) : value === k);
  return (
    <div className="field" role="group" aria-labelledby={id}>
      <span className="field-label" id={id}>{label}</span>
      <div className={`chips ${plans ? 'chips-plan' : ''}`}>
        {options.map(([k, text]) => (
          <button key={k} type="button" className="chip" aria-pressed={isOn(k)} onClick={() => onChange(k)}>
            {plans && <PlanGlyph bhk={k} size={planSize} />}
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Avatar({ name, src, size }) {
  const className = `avatar ${size === 'lg' ? 'avatar-lg' : ''}`;
  if (src) return <img className={className} src={thumb(src, size === 'lg' ? 300 : 120)} alt="" />;
  return <span className={className} aria-hidden="true">{initial(name)}</span>;
}

export function EmptyState({ title, children, action, bhk = '1RK' }) {
  return (
    <div className="empty">
      <PlanGlyph bhk={bhk} size={72} />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Loading({ label = 'Loading' }) {
  return <div className="loading" role="status"><span className="loading-bar" />{label}…</div>;
}

export function Alert({ kind = 'error', children }) {
  return <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export const StatusPill = ({ status }) => <span className={`pill ${status}`}>{status}</span>;

export function Switch({ label, description, checked, disabled, onChange }) {
  return (
    <label className={`cookie-toggle ${disabled ? 'is-disabled' : ''}`}>
      <span className="cookie-toggle-text">
        <span className="cookie-toggle-label">{label}</span>
        <span className="cookie-toggle-desc">{description}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`switch ${checked ? 'on' : ''}`}
      >
        <span className="switch-knob" />
      </button>
    </label>
  );
}
