import { useState } from 'react';
import type { Actions } from '@/lib/actions';
import type { Truck, TruckInput, TruckStatus } from '@/types';
import { Field, FormModal, Input, Select } from '@/components/ui';

export function TruckForm({ truck, actions, onClose }: { truck: Truck | null; actions: Actions; onClose: () => void }) {
  const [form, setForm] = useState<TruckInput>(truck ?? { code: '', plate: '', capacityM3: 16, fuelPct: 100, status: 'Disponible' });
  return (
    <FormModal
      title={truck ? `Modifier ${truck.code}` : 'Ajouter un camion'}
      onClose={onClose}
      onSubmit={() => (truck ? actions.updateTruck(truck.id, form) : actions.createTruck(form))}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code">
          <Input required readOnly={!!truck} placeholder="BEN-01" className="font-mono" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        </Field>
        <Field label="Immatriculation">
          <Input required placeholder="123 TU 4567" value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value })} />
        </Field>
        <Field label="Capacité (m³)">
          <Input required type="number" min={1} max={100} step="any" value={form.capacityM3} onChange={(e) => setForm({ ...form, capacityM3: Number(e.target.value) })} />
        </Field>
        <Field label="Carburant (%)">
          <Input required type="number" min={0} max={100} value={form.fuelPct} onChange={(e) => setForm({ ...form, fuelPct: Number(e.target.value) })} />
        </Field>
      </div>
      <Field label="Statut">
        <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TruckStatus })}>
          {(['Disponible', 'En tournée', 'Révision'] satisfies TruckStatus[]).map((s) => <option key={s}>{s}</option>)}
        </Select>
      </Field>
    </FormModal>
  );
}
