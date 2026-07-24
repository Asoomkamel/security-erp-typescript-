import { ChevronDown } from 'lucide-react';
import type { CSSProperties, ReactNode, SelectHTMLAttributes } from 'react';

export function AppSelect({
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="app-select-wrap">
      <select {...props} className={`input select-input ${className}`.trim()}>
        {children}
      </select>
      <ChevronDown className="app-select-icon" size={17} aria-hidden="true" />
    </span>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  children,
  required = false,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="field-block">
      <span className="field-label">{label}{required ? ' *' : ''}</span>
      <AppSelect value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled}>
        {children}
      </AppSelect>
    </label>
  );
}

export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  minLabel,
  maxLabel,
  valueLabel,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  minLabel: string;
  maxLabel: string;
  valueLabel: string;
  disabled?: boolean;
}) {
  const progress = ((value - min) / (max - min)) * 100;
  return (
    <div className="range-field">
      <div className="range-field-header"><span>{label}</span><strong>{valueLabel}</strong></div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--range-progress': `${progress}%` } as CSSProperties}
      />
      <div className="range-field-labels"><span>{minLabel}</span><span>{maxLabel}</span></div>
    </div>
  );
}

export function ToggleSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="toggle-row">
      <div><div className="toggle-label">{label}</div>{description ? <div className="toggle-description">{description}</div> : null}</div>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="toggle-track"><span className="toggle-thumb" /></span>
    </label>
  );
}
