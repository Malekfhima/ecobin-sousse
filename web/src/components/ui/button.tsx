import type React from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cx } from './cx';

const BUTTON_VARIANTS = {
  primary: 'bg-primary text-on-primary hover:brightness-110',
  secondary: 'bg-surface-container-low border border-outline text-on-surface hover:border-smart-accent',
  danger: 'bg-critical-red text-on-critical-red hover:brightness-110',
  success: 'bg-eco-green-container text-on-eco-green-container hover:brightness-95',
  ghost: 'text-secondary hover:underline',
};
const BUTTON_SIZES = {
  sm: 'min-h-9 px-3 rounded-lg text-xs',
  md: 'min-h-11 px-4 rounded-xl text-sm',
  lg: 'min-h-14 px-6 rounded-2xl text-base',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: keyof typeof BUTTON_SIZES;
  icon?: LucideIcon;
  loading?: boolean;
}

export function Button({ variant = 'primary', size = 'md', icon: Icon, loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition disabled:opacity-50 disabled:cursor-not-allowed',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
}

export function IconButton({ icon: Icon, label, danger, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'relative inline-flex items-center justify-center w-10 h-10 rounded-xl border border-outline bg-surface-container-low transition-colors shrink-0',
        danger ? 'text-critical-red hover:bg-critical-container' : 'text-on-surface hover:border-smart-accent',
        className
      )}
      {...props}
    >
      <Icon className="w-4 h-4" aria-hidden />
    </button>
  );
}
