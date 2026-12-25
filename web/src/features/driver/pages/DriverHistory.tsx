import { CheckCircle2, History, Route, Trash2 } from 'lucide-react';
import { formatDateTime, formatDuration, formatNumber, matches } from '@/lib/format';
import type { CollectionRoute } from '@/types';
import { Card, EmptyState, PageHeader, StatCard, Table } from '@/components/ui';
import { ROUTE_STATUS, StatusBadge } from '@/components/ui/status';

const collectedIn = (r: CollectionRoute) => r.stops.filter((s) => s.collected).length;

export function DriverHistory({ routes, search }: { routes: CollectionRoute[]; search: string }) {
  const finished = routes.filter((r) => r.status === 'FINISHED');
  // Une tournee remplacee n'a jamais ete effectuee.
  const visible = routes.filter((r) => r.status !== 'CANCELLED' && matches(search, r.id, r.truckCode));
  return (
    <>
      <PageHeader title="Mes tournées" subtitle="Vos dernières tournées, de la plus récente à la plus ancienne." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Tournées terminées" value={finished.length} icon={CheckCircle2} tone="success" />
        <StatCard label="Bacs collectés" value={finished.reduce((n, r) => n + collectedIn(r), 0)} icon={Trash2} tone="success" />
        <StatCard label="Distance prévue cumulée" value={formatNumber(finished.reduce((n, r) => n + r.distanceKm, 0), 1, 'km')} icon={Route} tone="info" />
      </div>
      <Card className="overflow-hidden">
        {visible.length === 0 ? (
          <EmptyState icon={History} title="Aucune tournée" text="Vos tournées apparaîtront ici." />
        ) : (
          <Table columns={[{ label: 'Tournée' }, { label: 'Date' }, { label: 'Camion' }, { label: 'Bacs', right: true }, { label: 'Distance', right: true }, { label: 'Conduite', right: true }, { label: 'État' }]}>
            {visible.map((r) => (
              <tr key={r.id} className="hover:bg-surface-container-low">
                <td className="font-mono text-xs font-semibold">{r.id}</td>
                <td>{formatDateTime(r.date)}</td>
                <td className="font-mono text-xs">{r.truckCode}</td>
                <td className="text-right tabular-nums">{collectedIn(r)} / {r.stops.length}</td>
                <td className="text-right tabular-nums">{formatNumber(r.distanceKm, 1, 'km')}</td>
                <td className="text-right tabular-nums">{formatDuration(r.durationMin)}</td>
                <td><StatusBadge meta={ROUTE_STATUS[r.status]} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
