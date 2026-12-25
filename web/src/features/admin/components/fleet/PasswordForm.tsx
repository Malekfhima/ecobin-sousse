import { useState } from 'react';
import type { Actions } from '@/lib/actions';
import type { Driver } from '@/types';
import { Field, FormModal, Input, useRun } from '@/components/ui';

export function PasswordForm({ driver, actions, onClose }: { driver: Driver; actions: Actions; onClose: () => void }) {
  const run = useRun();
  const [password, setPassword] = useState('');
  return (
    <FormModal
      title="Réinitialiser le mot de passe"
      onClose={onClose}
      onSubmit={async () => {
        await actions.resetPassword(driver.userId!, password);
        run(Promise.resolve(), `Mot de passe de ${driver.name} modifié.`);
      }}
    >
      <Field label={`Nouveau mot de passe pour ${driver.name}`} hint="6 caractères minimum.">
        <Input required minLength={6} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
    </FormModal>
  );
}
