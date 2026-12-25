import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Actions } from '../../hooks/useAppData';
import { byUrgency, DISTRICTS, formatDateTime, matches } from '../../lib/format';
import type { Bin, BinInput } from '../../types';
import { CityMap, SOUSSE } from '../map/CityMap';
import { Button, Card, EmptyState, Field, FillBar, FormModal, IconButton, Input, PageHeader, Select, Table, useRun } from '../ui';
import { BIN_STATUS, StatusBadge } from '../ui/status';

const PAGE_SIZE = 10;
const WASTE_TYPES = ['Ordures ménagères', 'Recyclable / Plastique', 'Verre'];
const CAPACITIES = [360, 660, 1100];

function nextBinId(bins: Bin[]) {
  const max = Math.max(0, ...bins.map((b) => Number(/^BIN-(\d+)$/.exec(b.id)?.[1] ?? 0)));
  return `BIN-${String(max + 1).padStart(3, '0')}`;
}

export function AdminBinsManager({ bins, search, actions }: { bins: Bin[]; search: string; actions: Actions }) {
  const run = useRun();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Bin | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Bin | null>(null);

  const filtered = useMemo(
    () => bins.filter((b) => matches(search, b.id, b.address, b.wasteType, b.district)).sort(byUrgency),
    [bins, search]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;

  return (
    <>
      <PageHeader title="Gestion des bacs" subtitle="Conteneurs équipés de capteurs, du plus urgent au moins urgent.">
        <Button icon={Plus} onClick={() => setEditing('new')}>Ajouter un bac</Button>
      </PageHeader>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Trash2}
            title={bins.length ? 'Aucun résultat' : 'Aucun bac enregistré'}
            text={bins.length ? 'Modifiez votre recherche.' : 'Ajoutez un premier bac avec l’identifiant de son capteur.'}
          />
        ) : (
          <>
            <Table
              columns={[
                { label: 'Bac' }, { label: 'Emplacement' }, { label: 'Type' }, { label: 'Capacité', right: true },
                { label: 'Remplissage' }, { label: 'État' }, { label: 'Dernière mesure' }, { label: 'Actions', right: true },
              ]}
            >
              {filtered.slice(start, start + PAGE_SIZE).map((bin) => (
                <tr key={bin.id} className="hover:bg-surface-container-low">
                  <td className="font-mono text-xs font-semibold">{bin.id}</td>
                  <td>
                    <span className="block max-w-64 truncate" title={bin.address}>{bin.address}</span>
                    <span className="block text-xs text-on-surface-variant">{bin.district}</span>
                  </td>
                  <td className="text-on-surface-variant">{bin.wasteType}</td>
                  <td className="text-right tabular-nums">{bin.capacityL.toLocaleString('fr-FR')} L</td>
                  <td>
                    <span className="flex items-center gap-2 tabular-nums font-semibold text-xs">
                      <FillBar value={bin.fill} className="w-20!" />{bin.fill} %
                    </span>
                  </td>
                  <td><StatusBadge meta={BIN_STATUS[bin.status]} /></td>
                  <td className="text-on-surface-variant tabular-nums">{formatDateTime(bin.lastSeen)}</td>
                  <td className="text-right">
                    <span className="inline-flex gap-1.5">
                      <IconButton icon={Pencil} label={`Modifier ${bin.id}`} onClick={() => setEditing(bin)} />
                      <IconButton icon={Trash2} label={`Supprimer ${bin.id}`} danger onClick={() => setDeleting(bin)} />
                    </span>
                  </td>
                </tr>
              ))}
            </Table>
            <div className="px-4 py-3 border-t border-outline-variant flex items-center justify-between gap-2">
              <p className="text-xs text-on-surface-variant tabular-nums">
                {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} sur {filtered.length}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>Précédent</Button>
                <Button size="sm" variant="secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Suivant</Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {editing && (
        <BinForm
          bin={editing === 'new' ? null : editing}
          bins={bins}
          actions={actions}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <FormModal
          title={`Supprimer ${deleting.id} ?`}
          submitLabel="Supprimer"
          danger
          onClose={() => setDeleting(null)}
          onSubmit={async () => {
            await actions.deleteBin(deleting.id);
            run(Promise.resolve(), `Bac ${deleting.id} supprimé.`);
          }}
        >
          <p className="text-sm text-on-surface-variant">
            Le bac « {deleting.address} » et ses alertes seront supprimés définitivement.
          </p>
        </FormModal>
      )}
    </>
  );
}

function BinForm({ bin, bins, actions, onClose }: { bin: Bin | null; bins: Bin[]; actions: Actions; onClose: () => void }) {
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
