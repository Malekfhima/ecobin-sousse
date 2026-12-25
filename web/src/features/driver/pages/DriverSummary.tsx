import { CheckCircle2, Clock, Flag, History, ListChecks, Recycle, Route } from 'lucide-react';
import { formatDuration, formatNumber } from '@/lib/format';
import type { CollectionRoute, DriverScreen } from '@/types';
import { Button, Card, PageHeader, StatCard } from '@/components/ui';
import { ROUTE_STATUS, StatusBadge } from '@/components/ui/status';

interface DriverSummaryProps {
  route: CollectionRoute;
  onFinish: () => void;
  onNavigate: (screen: DriverScreen) => void;
}

export function DriverSummary({ route, onFinish, onNavigate }: DriverSummaryProps) {
  const collected = route.stops.filter((s) => s.collected).length;
  const finished = route.status === 'FINISHED';
  const Icon = finished ? CheckCircle2 : ListChecks;
  return (
    <>
      <PageHeader title="Bilan de la tournée" subtitle={`Tournée ${route.id} · Camion ${route.truckCode}`}>
        <StatusBadge meta={ROUTE_STATUS[route.status]} />
      </PageHeader>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Bacs collectés" value={`${collected} / ${route.stops.length}`} icon={CheckCircle2} tone="success" />
        <StatCard label="Passages évités" value={route.binsAvoided} icon={Recycle} tone="success" />
        <StatCard label="Distance prévue" value={formatNumber(route.distanceKm, 1, 'km')} icon={Route} tone="info" />
        <StatCard label="Conduite prévue" value={formatDuration(route.durationMin)} icon={Clock} tone="info" />
      </div>
      <Card className="p-8 flex flex-col items-center text-center gap-4">
        <span className={`w-20 h-20 rounded-full flex items-center justify-center ${finished ? 'bg-eco-green-container text-on-eco-green-container' : 'bg-smart-accent-container text-on-smart-accent-container'}`}>
          <Icon className="w-10 h-10" aria-hidden />
        </span>
        <div>
          <h2 className="font-headline text-xl font-bold">{finished ? 'Tournée terminée, merci !' : 'Tournée non terminée'}</h2>
          <p className="text-sm text-on-surface-variant mt-1">{collected} bac(s) collecté(s) sur {route.stops.length}.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {route.status === 'IN_PROGRESS' && (
            <Button variant="secondary" icon={Flag} onClick={onFinish}>Terminer sans collecter le reste</Button>
          )}
          {finished
            ? <Button icon={History} onClick={() => onNavigate('history')}>Voir mes tournées</Button>
            : <Button icon={ListChecks} onClick={() => onNavigate('list')}>Revenir à la liste</Button>}
        </div>
      </Card>
    </>
  );
}
