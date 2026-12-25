import { useMemo, useState } from 'react';
import { BellOff, Check, Truck } from 'lucide-react';
import type { Actions } from '../../hooks/useAppData';
import { formatDateTime, formatElapsed, matches } from '../../lib/format';
import type { AlertItem, AlertState, Driver } from '../../types';
import { Badge, Button, Card, EmptyState, Field, FormModal, PageHeader, Segmented, Select, useRun } from '../ui';
import { ALERT_STATE, ALERT_TYPE, StatusBadge } from '../ui/status';

interface AdminAlertsCenterProps {
  alerts: AlertItem[];
  drivers: Driver[];
  search: string;
  actions: Actions;
}

const STATE_ORDER: Record<AlertState, number> = { NEW: 0, IN_PROGRESS: 1, RESOLVED: 2 };
const TYPE_ORDER = { FIRE: 0, FULL: 1, LOW_BATTERY: 2 };

export function AdminAlertsCenter({ alerts, drivers, search, actions }: AdminAlertsCenterProps) {
  const run = useRun();
  const [filter, setFilter] = useState<'OPEN' | AlertState>('OPEN');
  const [assigning, setAssigning] = useState<AlertItem | null>(null);

  const count = (state: AlertState) => alerts.filter((a) => a.state === state).length;
  const visible = useMemo(
    () =>
      alerts
        .filter((a) => (filter === 'OPEN' ? a.state !== 'RESOLVED' : a.state === filter))
        .filter((a) => matches(search, a.binId, a.address, ALERT_TYPE[a.type].label, a.driverName))
        .sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || TYPE_ORDER[a.type] - TYPE_ORDER[b.type]),
    [alerts, filter, search]
  );

  return (
    <>
      <PageHeader title="Centre d’alertes" subtitle="Incendies d’abord, puis bacs pleins et batteries faibles.">
        <Segmented
          label="Filtrer les alertes"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'OPEN', label: `Actives (${count('NEW') + count('IN_PROGRESS')})` },
            { value: 'NEW', label: `Nouvelles (${count('NEW')})` },
            { value: 'IN_PROGRESS', label: `En cours (${count('IN_PROGRESS')})` },
            { value: 'RESOLVED', label: `Résolues (${count('RESOLVED')})` },
          ]}
        />
      </PageHeader>

      {visible.length === 0 && (
        <Card>
          <EmptyState icon={BellOff} title="Aucune alerte" text="Les capteurs ne signalent rien dans cette vue." />
        </Card>
      )}

      <ul className="flex flex-col gap-3">
        {visible.map((alert) => {
          const type = ALERT_TYPE[alert.type];
          const open = alert.state !== 'RESOLVED';
          const Icon = type.icon;
          return (
            <li key={alert.id}>
              <Card className={`p-4 lg:p-5 flex flex-wrap items-center gap-4 ${open && alert.type === 'FIRE' ? 'border-critical-red!' : ''}`}>
                <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  !open ? 'bg-surface-container-high text-on-surface-variant'
                    : alert.type === 'FIRE' ? 'bg-critical-red text-on-critical-red'
                    : alert.type === 'FULL' ? 'bg-critical-container text-on-critical-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}>
                  <Icon className="w-5 h-5" aria-hidden />
                </span>
                <div className="flex-1 min-w-56 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{type.label}</h2>
                    <span className="font-mono text-sm text-on-surface-variant">{alert.binId}</span>
                    <StatusBadge meta={ALERT_STATE[alert.state]} />
                    {alert.driverName && <Badge icon={Truck}>{alert.driverName}</Badge>}
                  </div>
                  <p className="text-sm">{alert.address ?? 'Bac supprimé'}</p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {formatDateTime(alert.createdAt)}
                    {alert.acknowledgedAt && ` · prise en charge en ${formatElapsed(alert.createdAt, alert.acknowledgedAt)}`}
                    {alert.resolvedAt && ` · résolue en ${formatElapsed(alert.createdAt, alert.resolvedAt)}`}
                  </p>
                </div>
                {open && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      icon={Truck}
                      variant={alert.state === 'NEW' ? 'primary' : 'secondary'}
                      onClick={() => setAssigning(alert)}
                    >
                      {alert.driverName ? 'Réassigner' : 'Assigner'}
                    </Button>
                    <Button variant="secondary" icon={Check} onClick={() => run(actions.resolveAlert(alert.id), 'Alerte résolue.')}>
                      Résoudre
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>

      {assigning && (
        <AssignModal alert={assigning} drivers={drivers} actions={actions} onClose={() => setAssigning(null)} />
      )}
    </>
  );
}

function AssignModal({ alert, drivers, actions, onClose }: { alert: AlertItem; drivers: Driver[]; actions: Actions; onClose: () => void }) {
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
