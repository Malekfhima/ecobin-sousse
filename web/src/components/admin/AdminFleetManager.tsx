import { useState } from 'react';
import { KeyRound, Pencil, Plus, Trash2, Truck as TruckIcon, UserPlus, Users } from 'lucide-react';
import type { Actions } from '../../hooks/useAppData';
import { initials, matches } from '../../lib/format';
import type { Driver, DriverInput, DriverStatus, Truck, TruckInput, TruckStatus } from '../../types';
import { Button, Card, EmptyState, Field, FormModal, IconButton, Input, PageHeader, Segmented, Select, StatCard, Table, useRun } from '../ui';
import { CREW_STATUS, StatusBadge } from '../ui/status';

interface AdminFleetManagerProps {
  drivers: Driver[];
  trucks: Truck[];
  search: string;
  actions: Actions;
}

type Dialog =
  | { kind: 'driver'; driver: Driver | null }
  | { kind: 'truck'; truck: Truck | null }
  | { kind: 'password'; driver: Driver }
  | { kind: 'delete'; name: string; text: string; remove: () => Promise<void> };

export function AdminFleetManager({ drivers, trucks, search, actions }: AdminFleetManagerProps) {
  const [tab, setTab] = useState<'drivers' | 'trucks'>('drivers');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const run = useRun();
  const close = () => setDialog(null);

  const visibleDrivers = drivers.filter((d) => matches(search, d.name, d.phone, d.email, d.truckCode, d.status));
  const visibleTrucks = trucks.filter((t) => matches(search, t.code, t.plate, t.driverName, t.status));
  const available = (items: Array<{ status: string }>) => items.filter((i) => i.status === 'Disponible').length;

  return (
    <>
      <PageHeader title="Chauffeurs et camions" subtitle="Équipes de collecte et disponibilité de la flotte.">
        <div className="flex flex-wrap gap-2">
          <Button variant={tab === 'trucks' ? 'primary' : 'secondary'} icon={Plus} onClick={() => setDialog({ kind: 'truck', truck: null })}>
            Ajouter un camion
          </Button>
          <Button variant={tab === 'drivers' ? 'primary' : 'secondary'} icon={UserPlus} onClick={() => setDialog({ kind: 'driver', driver: null })}>
            Ajouter un chauffeur
          </Button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Chauffeurs disponibles" value={`${available(drivers)} / ${drivers.length}`} icon={Users} tone="success" />
        <StatCard label="Camions disponibles" value={`${available(trucks)} / ${trucks.length}`} icon={TruckIcon} tone="success" />
        <StatCard label="En tournée" value={drivers.filter((d) => d.status === 'En tournée').length} icon={TruckIcon} tone="info" />
      </div>

      <div>
        <div className="inline-block mb-3">
          <Segmented
            label="Type de ressource"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'drivers', label: `Chauffeurs (${visibleDrivers.length})` },
              { value: 'trucks', label: `Camions (${visibleTrucks.length})` },
            ]}
          />
        </div>

        <Card className="overflow-hidden">
          {tab === 'drivers' && (visibleDrivers.length === 0 ? (
            <EmptyState icon={Users} title="Aucun chauffeur" text={drivers.length ? 'Modifiez votre recherche.' : 'Ajoutez un chauffeur : son compte de connexion est créé en même temps.'} />
          ) : (
            <Table columns={[{ label: 'Chauffeur' }, { label: 'Téléphone' }, { label: 'Permis' }, { label: 'Camion' }, { label: 'Statut' }, { label: 'Actions', right: true }]}>
              {visibleDrivers.map((d) => (
                <tr key={d.id} className="hover:bg-surface-container-low">
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center text-xs font-semibold shrink-0">{initials(d.name)}</span>
                      <span>
                        <span className="block font-semibold">{d.name}</span>
                        <span className="block text-xs text-on-surface-variant">{d.email ?? 'Sans compte'}</span>
                      </span>
                    </span>
                  </td>
                  <td className="tabular-nums">{d.phone ?? '—'}</td>
                  <td>{d.license ?? '—'}</td>
                  <td className="font-mono text-xs">{d.truckCode ?? '—'}</td>
                  <td><StatusBadge meta={CREW_STATUS[d.status]} /></td>
                  <td className="text-right">
                    <span className="inline-flex gap-1.5">
                      <IconButton icon={Pencil} label={`Modifier ${d.name}`} onClick={() => setDialog({ kind: 'driver', driver: d })} />
                      {d.userId && (
                        <IconButton icon={KeyRound} label={`Réinitialiser le mot de passe de ${d.name}`} onClick={() => setDialog({ kind: 'password', driver: d })} />
                      )}
                      <IconButton
                        icon={Trash2}
                        danger
                        label={`Supprimer ${d.name}`}
                        onClick={() => setDialog({
                          kind: 'delete', name: d.name, text: 'La fiche et le compte de connexion seront supprimés définitivement.',
                          remove: () => actions.deleteDriver(d.id),
                        })}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </Table>
          ))}

          {tab === 'trucks' && (visibleTrucks.length === 0 ? (
            <EmptyState icon={TruckIcon} title="Aucun camion" text={trucks.length ? 'Modifiez votre recherche.' : 'Ajoutez un camion pour pouvoir envoyer des tournées.'} />
          ) : (
            <Table columns={[{ label: 'Camion' }, { label: 'Immatriculation' }, { label: 'Capacité', right: true }, { label: 'Carburant', right: true }, { label: 'Statut' }, { label: 'Chauffeur' }, { label: 'Actions', right: true }]}>
              {visibleTrucks.map((t) => (
                <tr key={t.id} className="hover:bg-surface-container-low">
                  <td className="font-mono text-xs font-semibold">{t.code}</td>
                  <td className="tabular-nums">{t.plate}</td>
                  <td className="text-right tabular-nums">{t.capacityM3} m³</td>
                  <td className="text-right tabular-nums">{t.fuelPct} %</td>
                  <td><StatusBadge meta={CREW_STATUS[t.status]} /></td>
                  <td>{t.driverName ?? '—'}</td>
                  <td className="text-right">
                    <span className="inline-flex gap-1.5">
                      <IconButton icon={Pencil} label={`Modifier ${t.code}`} onClick={() => setDialog({ kind: 'truck', truck: t })} />
                      <IconButton
                        icon={Trash2}
                        danger
                        label={`Supprimer ${t.code}`}
                        onClick={() => setDialog({
                          kind: 'delete', name: t.code, text: 'Le camion sera retiré de la flotte et de son chauffeur.',
                          remove: () => actions.deleteTruck(t.id),
                        })}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </Table>
          ))}
        </Card>
      </div>

      {dialog?.kind === 'driver' && <DriverForm driver={dialog.driver} trucks={trucks} actions={actions} onClose={close} />}
      {dialog?.kind === 'truck' && <TruckForm truck={dialog.truck} actions={actions} onClose={close} />}
      {dialog?.kind === 'password' && <PasswordForm driver={dialog.driver} actions={actions} onClose={close} />}
      {dialog?.kind === 'delete' && (
        <FormModal
          title={`Supprimer ${dialog.name} ?`}
          submitLabel="Supprimer"
          danger
          onClose={close}
          onSubmit={async () => {
            await dialog.remove();
            run(Promise.resolve(), `${dialog.name} supprimé.`);
          }}
        >
          <p className="text-sm text-on-surface-variant">{dialog.text}</p>
        </FormModal>
      )}
    </>
  );
}

function DriverForm({ driver, trucks, actions, onClose }: { driver: Driver | null; trucks: Truck[]; actions: Actions; onClose: () => void }) {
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

function TruckForm({ truck, actions, onClose }: { truck: Truck | null; actions: Actions; onClose: () => void }) {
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

function PasswordForm({ driver, actions, onClose }: { driver: Driver; actions: Actions; onClose: () => void }) {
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
