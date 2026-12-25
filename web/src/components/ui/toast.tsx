import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { errorMessage } from '@/lib/api';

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
