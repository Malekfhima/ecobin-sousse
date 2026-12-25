import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cx } from './cx';

export const inputClass =
  'w-full min-h-10 px-3 py-2 rounded-xl bg-surface-container-low border border-outline text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-smart-accent read-only:opacity-70';

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactElement<{ id?: string }> }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <label htmlFor={id} className="text-xs font-semibold text-on-surface-variant">{label}</label>
      {React.cloneElement(children, { id })}
      {hint && <p className="text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputClass, className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(inputClass, className)} {...props} />;
}

export function FormError({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-critical-container text-on-critical-container text-sm font-medium">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full overflow-x-auto gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors tabular-nums',
            o.value === value ? 'bg-surface-container shadow-sm text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
