import { useState } from 'react';
import { BellOff, Navigation } from 'lucide-react';
import { formatDateTime, matches } from '@/lib/format';
import type { AlertItem } from '@/types';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { ALERT_STATE, ALERT_TYPE, StatusBadge } from '@/components/ui/status';

interface DriverAlertsProps {
  alerts: AlertItem[];
  search: string;
  onOpenFire: (alertId: string) => void;
  onAcknowledge: (alertId: string) => Promise<unknown>;
  onSelectStop: (binId: string) => void;
}

export function DriverAlerts({ alerts, search, onOpenFire, onAcknowledge, onSelectStop }: DriverAlertsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const visible = alerts
    .filter((a) => matches(search, a.binId, a.address, ALERT_TYPE[a.type].label))
    .sort((a, b) => Number(b.type === 'FIRE') - Number(a.type === 'FIRE') || b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader title="Alertes" subtitle="Tous les incendies, et les bacs pleins de votre tournée." />
      {visible.length === 0 ? (
        <Card><EmptyState icon={BellOff} title="Aucune alerte" text="Rien à signaler pour le moment." /></Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((alert) => {
            const type = ALERT_TYPE[alert.type];
            const fire = alert.type === 'FIRE';
            const Icon = type.icon;
            return (
              <li key={alert.id}>
                <Card className={`p-4 lg:p-5 flex flex-wrap items-center gap-4 ${fire ? 'border-critical-red!' : ''}`}>
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${fire ? 'bg-critical-red text-on-critical-red' : 'bg-critical-container text-on-critical-container'}`}>
                    <Icon className="w-5 h-5" aria-hidden />
                  </span>
                  <div className="flex-1 min-w-52">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{type.label}</span>
                      <span className="font-mono text-sm text-on-surface-variant">{alert.binId}</span>
                      <StatusBadge meta={ALERT_STATE[alert.state]} />
                    </p>
                    <p className="text-sm mt-1">{alert.address ?? 'Bac supprimé'}</p>
                    <p className="text-xs text-on-surface-variant tabular-nums">
                      {formatDateTime(alert.createdAt)}{alert.driverName && ` · prise en charge par ${alert.driverName}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {fire && alert.state === 'NEW' && (
                      <Button
                        variant="danger"
                        icon={Navigation}
                        loading={busy === alert.id}
                        onClick={async () => {
                          setBusy(alert.id);
                          await onAcknowledge(alert.id);
                          setBusy(null);
                        }}
                      >
                        J’y vais
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => (fire ? onOpenFire(alert.id) : onSelectStop(alert.binId))}>
                      {fire ? 'Détails' : 'Y aller'}
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
