import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X, type LucideIcon } from 'lucide-react';
import { errorMessage } from '../../lib/api';

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ');

/* ---------------------------------- Bouton --------------------------------- */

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

/* ------------------------------- Mise en page ------------------------------ */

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

/* -------------------------------- Formulaires ------------------------------- */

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

/* ---------------------------------- Modales --------------------------------- */

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // <dialog> natif : focus retenu dans la fenetre, fermeture par Echap.
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface-container text-on-surface shadow-xl backdrop:bg-navy/60"
    >
      <div className="p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="font-headline text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low">
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Formulaire en fenetre : gere l'envoi, l'attente et l'affichage de l'erreur du serveur. */
export function FormModal({ title, submitLabel = 'Enregistrer', danger, onSubmit, onClose, children }: {
  title: string;
  submitLabel?: string;
  danger?: boolean;
  onSubmit: () => Promise<void>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSubmit();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {children}
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} loading={busy}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------- Notifications ------------------------------ */

type Toast = { id: number; ok: boolean; text: string };
/** Execute une action et affiche son resultat. Renvoie true si elle a reussi. */
type Run = (action: Promise<unknown>, success?: string) => Promise<boolean>;

const ToastContext = createContext<Run>(async () => false);
export const useRun = () => useContext(ToastContext);

const TOAST_MS = 4500;

/** Au-dela, les notifications masqueraient l'ecran. */
const MAX_TOASTS = 2;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const run = useCallback<Run>(async (action, success) => {
    const push = (ok: boolean, text: string) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(1 - MAX_TOASTS), { id, ok, text }]);
      window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), TOAST_MS);
    };
    try {
      await action;
      if (success) push(true, success);
      return true;
    } catch (e) {
      push(false, errorMessage(e));
      return false;
    }
  }, []);

  return (
    <ToastContext.Provider value={run}>
      {children}
      <div role="status" className="fixed z-50 top-16 sm:top-auto sm:bottom-6 inset-x-4 sm:left-auto sm:right-6 sm:w-96 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="flex items-start gap-3 p-4 rounded-xl shadow-lg bg-navy text-on-navy border border-navy-line text-sm font-medium">
            {t.ok
              ? <CheckCircle2 className="w-5 h-5 text-eco-green shrink-0" aria-hidden />
              : <AlertCircle className="w-5 h-5 text-red-400 shrink-0" aria-hidden />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
