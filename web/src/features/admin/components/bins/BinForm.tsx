import { useMemo, useState } from 'react';
import type { Actions } from '@/lib/actions';
import { DISTRICTS } from '@/lib/format';
import type { Bin, BinInput } from '@/types';
import { CityMap, SOUSSE } from '@/components/map/CityMap';
import { Field, FormModal, Input, Select, useRun } from '@/components/ui';

const WASTE_TYPES = ['Ordures ménagères', 'Recyclable / Plastique', 'Verre'];
const CAPACITIES = [360, 660, 1100];

function nextBinId(bins: Bin[]) {
  const max = Math.max(0, ...bins.map((b) => Number(/^BIN-(\d+)$/.exec(b.id)?.[1] ?? 0)));
  return `BIN-${String(max + 1).padStart(3, '0')}`;
}

export function BinForm({ bin, bins, actions, onClose }: { bin: Bin | null; bins: Bin[]; actions: Actions; onClose: () => void }) {
  const run = useRun();
  const [form, setForm] = useState<BinInput>(
    () => bin ?? {
      id: nextBinId(bins), address: '', district: 'Centre', wasteType: WASTE_TYPES[0], capacityL: 1100,
      heightCm: 100, deadZoneCm: 5, lat: SOUSSE[0], lng: SOUSSE[1],
    }
  );
  const set = <K extends keyof BinInput>(key: K, value: BinInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  // Une valeur deja en base mais absente de la liste reste selectionnable.
  const options = <T,>(known: T[], current: T) => (known.includes(current) ? known : [...known, current]);
  const others = useMemo(() => bins.filter((b) => b.id !== bin?.id), [bins, bin]);
  const picked = useMemo((): [number, number] => [form.lat, form.lng], [form.lat, form.lng]);

  return (
    <FormModal
      title={bin ? `Modifier ${bin.id}` : 'Ajouter un bac'}
      onClose={onClose}
      onSubmit={async () => {
        await (bin ? actions.updateBin(form) : actions.createBin(form));
        run(Promise.resolve(), `Bac ${form.id.toUpperCase()} enregistré.`);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Identifiant du capteur">
          <Input required readOnly={!!bin} value={form.id} onChange={(e) => set('id', e.target.value)} className="font-mono" />
        </Field>
        <Field label="Quartier">
          <Select value={form.district} onChange={(e) => set('district', e.target.value)}>
            {options(DISTRICTS.map((d) => d.value), form.district).map((d) => (
              <option key={d} value={d}>{DISTRICTS.find((x) => x.value === d)?.label ?? d}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Adresse">
        <Input required placeholder="Ex : Avenue Habib Bourguiba" value={form.address} onChange={(e) => set('address', e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type de déchet">
          <Select value={form.wasteType} onChange={(e) => set('wasteType', e.target.value)}>
            {options(WASTE_TYPES, form.wasteType).map((t) => <option key={t}>{t}</option>)}
          </Select>
        </Field>
        <Field label="Capacité">
          <Select value={form.capacityL} onChange={(e) => set('capacityL', Number(e.target.value))}>
            {options(CAPACITIES, form.capacityL).map((c) => <option key={c} value={c}>{c.toLocaleString('fr-FR')} L</option>)}
          </Select>
        </Field>
        <Field label="Hauteur du bac (cm)">
          <Input type="number" required min={10} max={500} value={form.heightCm} onChange={(e) => set('heightCm', Number(e.target.value))} />
        </Field>
        <Field label="Zone morte du capteur (cm)">
          <Input type="number" required min={0} max={form.heightCm - 1} value={form.deadZoneCm} onChange={(e) => set('deadZoneCm', Number(e.target.value))} />
        </Field>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold text-on-surface-variant">
          Position : cliquez sur la carte <span className="font-mono font-normal">({form.lat.toFixed(5)}, {form.lng.toFixed(5)})</span>
        </p>
        <div className="h-52 rounded-xl overflow-hidden border border-outline">
          <CityMap
            label="Choisir la position du bac"
            bins={others}
            picked={picked}
            onPick={([lat, lng]) => setForm((f) => ({ ...f, lat, lng }))}
          />
        </div>
      </div>
    </FormModal>
  );
}
