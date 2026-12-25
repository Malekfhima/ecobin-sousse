import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { errorMessage } from '@/lib/api';
import { Button } from './button';
import { FormError } from './form';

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
