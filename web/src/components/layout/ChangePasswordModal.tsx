import { useState } from 'react';
import { api } from '@/lib/api';
import { Field, FormModal, Input, useRun } from '@/components/ui';

export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const run = useRun();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  return (
    <FormModal
      title="Changer le mot de passe"
      onClose={onClose}
      onSubmit={async () => {
        await api.post('/auth/change-password', { current_password: current, new_password: next });
        run(Promise.resolve(), 'Mot de passe modifié.');
      }}
    >
      <Field label="Mot de passe actuel">
        <Input type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label="Nouveau mot de passe" hint="6 caractères minimum.">
        <Input type="password" required minLength={6} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
    </FormModal>
  );
}
