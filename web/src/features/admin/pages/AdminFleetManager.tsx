import { useState } from 'react';
import { Plus, Truck as TruckIcon, UserPlus, Users } from 'lucide-react';
import type { Actions } from '@/lib/actions';
import { matches } from '@/lib/format';
import type { Driver, Truck } from '@/types';
import { Button, Card, EmptyState, FormModal, PageHeader, Segmented, StatCard, useRun } from '@/components/ui';
import { DriversTable } from '../components/fleet/DriversTable';
import { TrucksTable } from '../components/fleet/TrucksTable';
import { DriverForm } from '../components/fleet/DriverForm';
import { TruckForm } from '../components/fleet/TruckForm';
import { PasswordForm } from '../components/fleet/PasswordForm';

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
            <DriversTable
              drivers={visibleDrivers}
              onEdit={(driver) => setDialog({ kind: 'driver', driver })}
              onResetPassword={(driver) => setDialog({ kind: 'password', driver })}
              onDelete={(d) => setDialog({
                kind: 'delete', name: d.name, text: 'La fiche et le compte de connexion seront supprimés définitivement.',
                remove: () => actions.deleteDriver(d.id),
              })}
            />
          ))}

          {tab === 'trucks' && (visibleTrucks.length === 0 ? (
            <EmptyState icon={TruckIcon} title="Aucun camion" text={trucks.length ? 'Modifiez votre recherche.' : 'Ajoutez un camion pour pouvoir envoyer des tournées.'} />
          ) : (
            <TrucksTable
              trucks={visibleTrucks}
              onEdit={(truck) => setDialog({ kind: 'truck', truck })}
              onDelete={(t) => setDialog({
                kind: 'delete', name: t.code, text: 'Le camion sera retiré de la flotte et de son chauffeur.',
                remove: () => actions.deleteTruck(t.id),
              })}
            />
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
