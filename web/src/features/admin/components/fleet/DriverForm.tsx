import { useState } from 'react';
import type { Actions } from '@/lib/actions';
import type { Driver, DriverInput, DriverStatus, Truck } from '@/types';
import { Field, FormModal, Input, Select } from '@/components/ui';

export function DriverForm({ driver, trucks, actions, onClose }: { driver: Driver | null; trucks: Truck[]; actions: Actions; onClose: () => void }) {
  const [form, setForm] = useState<DriverInput>({
    name: driver?.name ?? '',
    phone: driver?.phone ?? '',
    email: driver?.email ?? '',
    license: driver?.license ?? 'Permis C',
    truckCode: driver?.truckCode ?? '',
    status: driver?.status ?? 'Disponible',
    password: '',
  });
  const set = (key: keyof DriverInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const hasAccount = !driver || !!driver.userId;

  return (
    <FormModal
      title={driver ? `Modifier ${driver.name}` : 'Ajouter un chauffeur'}
      onClose={onClose}
      onSubmit={() => {
        const input = { ...form, email: hasAccount ? form.email : (undefined as unknown as string) };
        return driver ? actions.updateDriver(driver.id, input) : actions.createDriver(input);
      }}
    >
      <Field label="Nom complet"><Input required value={form.name} onChange={set('name')} /></Field>
      <Field label="Téléphone"><Input required type="tel" placeholder="+216 98 000 000" value={form.phone} onChange={set('phone')} /></Field>
      {hasAccount && (
        <Field label="E-mail de connexion"><Input required type="email" value={form.email} onChange={set('email')} /></Field>
      )}
      {!driver && (
        <Field label="Mot de passe initial" hint="6 caractères minimum. Le chauffeur pourra le changer.">
          <Input required minLength={6} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Permis">
          <Select value={form.license} onChange={set('license')}>
            <option>Permis C</option>
            <option>Permis EC</option>
          </Select>
        </Field>
        <Field label="Camion habituel">
          <Select value={form.truckCode} onChange={set('truckCode')}>
            <option value="">Non assigné</option>
            {trucks.map((t) => <option key={t.id} value={t.code}>{t.code}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Statut">
        <Select value={form.status} onChange={set('status')}>
          {(['Disponible', 'En tournée', 'Hors service'] satisfies DriverStatus[]).map((s) => <option key={s}>{s}</option>)}
        </Select>
      </Field>
    </FormModal>
  );
}
