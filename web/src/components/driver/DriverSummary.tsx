import { CheckCircle2, Flag, Home, ListChecks } from 'lucide-react';
import { formatDuration, formatNumber } from '../../lib/format';
import type { CollectionRoute, DriverScreen } from '../../types';
import { Button, StatCard } from '../ui';
import { ROUTE_STATUS, StatusBadge } from '../ui/status';
import { DriverHeader } from './shared';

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
      <DriverHeader route={route} title="Bilan de la tournée">
        <StatusBadge meta={ROUTE_STATUS[route.status]} />
      </DriverHeader>
      <main className="flex-1 p-5 flex flex-col justify-center gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <span className={`w-20 h-20 rounded-full flex items-center justify-center ${finished ? 'bg-eco-green-container text-on-eco-green-container' : 'bg-smart-accent-container text-on-smart-accent-container'}`}>
            <Icon className="w-10 h-10" aria-hidden />
          </span>
          <h2 className="font-headline text-xl font-bold">{finished ? 'Tournée terminée, merci !' : 'Tournée non terminée'}</h2>
          <p className="text-sm text-on-surface-variant">{collected} bac(s) collecté(s) sur {route.stops.length}.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Bacs collectés" value={`${collected} / ${route.stops.length}`} />
          <StatCard label="Passages évités" value={route.binsAvoided} />
          <StatCard label="Distance prévue" value={formatNumber(route.distanceKm, 1, 'km')} />
          <StatCard label="Conduite prévue" value={formatDuration(route.durationMin)} />
        </div>
        <div className="flex flex-col gap-2">
          {route.status === 'IN_PROGRESS' && (
            <Button variant="secondary" size="lg" icon={Flag} onClick={onFinish}>Terminer sans collecter le reste</Button>
          )}
          <Button size="lg" icon={finished ? Home : ListChecks} onClick={() => onNavigate(finished ? 'home' : 'list')}>
            {finished ? 'Retour à l’accueil' : 'Revenir à la liste'}
          </Button>
        </div>
      </main>
    </>
  );
}
