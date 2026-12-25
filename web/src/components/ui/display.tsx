import type React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from './cx';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('bg-surface-container border border-outline-variant rounded-2xl shadow-sm', className)} {...props} />;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="font-headline text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-on-surface-variant mt-0.5">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

const TONES = {
  neutral: 'bg-surface-container-high text-on-surface',
  success: 'bg-eco-green-container text-on-eco-green-container',
  warning: 'bg-warning-container text-on-warning-container',
  critical: 'bg-critical-container text-on-critical-container',
  fire: 'bg-critical-red text-on-critical-red',
  info: 'bg-smart-accent-container text-on-smart-accent-container',
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = 'neutral', icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap tabular-nums', TONES[tone])}>
      {Icon && <Icon className="w-3.5 h-3.5" aria-hidden />}
      {children}
    </span>
  );
}

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: Tone;
  onClick?: () => void;
  active?: boolean;
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'neutral', onClick, active }: StatCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      {...(onClick && { type: 'button' as const, onClick, 'aria-pressed': active })}
      className={cx(
        'text-left bg-surface-container border rounded-2xl p-4 shadow-sm flex items-start justify-between gap-2 transition-colors',
        active ? 'border-smart-accent ring-1 ring-smart-accent' : 'border-outline-variant',
        onClick && !active && 'hover:border-outline'
      )}
    >
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-on-surface-variant">{label}</span>
        <span className="block font-headline text-2xl font-bold tabular-nums mt-1">{value}</span>
        {hint && <span className="block text-xs text-on-surface-variant mt-1">{hint}</span>}
      </span>
      {Icon && (
        <span className={cx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', TONES[tone])}>
          <Icon className="w-4 h-4" aria-hidden />
        </span>
      )}
    </Tag>
  );
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="p-10 flex flex-col items-center text-center gap-3">
      <span className="w-12 h-12 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center">
        <Icon className="w-6 h-6" aria-hidden />
      </span>
      <div>
        <p className="font-headline font-semibold">{title}</p>
        <p className="text-sm text-on-surface-variant mt-0.5 max-w-sm">{text}</p>
      </div>
      {children}
    </div>
  );
}

export function FillBar({ value, className }: { value: number; className?: string }) {
  const color = value >= 80 ? 'bg-critical-red' : value >= 50 ? 'bg-warning-yellow' : 'bg-eco-green';
  return (
    <div className={cx('w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden', className)}>
      <div className={cx('h-full rounded-full transition-all duration-300', color)} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Table({ columns, children }: { columns: Array<{ label: string; right?: boolean }>; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_td]:whitespace-nowrap">
        <thead className="bg-surface-container-low border-b border-outline-variant">
          <tr>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={cx('px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap', c.right && 'text-right')}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">{children}</tbody>
      </table>
    </div>
  );
}
