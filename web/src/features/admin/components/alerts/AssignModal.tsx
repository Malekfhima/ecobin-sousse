import { useState } from 'react';
import type { Actions } from '@/lib/actions';
import type { AlertItem, Driver } from '@/types';
import { Field, FormModal, Select } from '@/components/ui';

export function AssignModal({ alert, drivers, actions, onClose }: { alert: AlertItem; drivers: Driver[]; actions: Actions; onClose: () => void }) {
  const available = drivers.filter((d) => d.status !== 'Hors service');
  const [driverId, setDriverId] = useState('');
  return (
    <FormModal
      title={`Assigner l’alerte ${alert.binId}`}
      submitLabel="Assigner"
      onClose={onClose}
      onSubmit={() => actions.assignAlert(alert.id, driverId)}
    >
      <Field label="Chauffeur" hint={available.length ? 'Il reçoit une notification.' : 'Ajoutez d’abord un chauffeur dans « Chauffeurs & camions ».'}>
        <Select required value={driverId} onChange={(e) => setDriverId(e.target.value)}>
          <option value="" disabled>Choisir un chauffeur</option>
          {available.map((d) => (
            <option key={d.id} value={d.id}>{d.name} — {d.status}</option>
          ))}
        </Select>
      </Field>
    </FormModal>
  );
}
