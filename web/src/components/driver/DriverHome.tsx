import { useState } from 'react';
import { Flag, Flame, Navigation, PlayCircle, Wrench } from 'lucide-react';
import { formatDuration, formatNumber } from '../../lib/format';
import type { Bin, CollectionRoute, DriverScreen, User } from '../../types';
import { CityMap } from '../map/CityMap';
import { Badge, Button, Card, Field, FormModal, inputClass, useRun } from '../ui';
import { ROUTE_STATUS, StatusBadge } from '../ui/status';
import type { StopWithBin } from './shared';

interface DriverHomeProps {
  user: User;
  route: CollectionRoute | null;
  stops: StopWithBin[];
  online: boolean;
  fireBin?: Bin;
  noRoute: React.ReactNode;
  onStart: () => void;
  onNavigate: (screen: DriverScreen) => void;
  onReportIssue: (message: string) => Promise<void>;
}

export function DriverHome({ user, route, stops, online, fireBin, noRoute, onStart, onNavigate, onReportIssue }: DriverHomeProps) {
  const run = useRun();
  const [issueOpen, setIssueOpen] = useState(false);
  const [issue, setIssue] = useState('');
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const remaining = stops.filter((s) => !s.collected).length;

  return (
    <>
      <header className="bg-navy text-on-navy px-4 pb-4 pt-1 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-headline text-lg font-semibold truncate">Bonjour, {user.name.split(' ')[0]}</h1>
          <p className="text-xs text-on-navy-muted first-letter:uppercase">{today}</p>
        </div>
        <Badge tone={online ? 'success' : 'critical'}>{online ? 'En ligne' : 'Hors ligne'}</Badge>
      </header>

      <main className="flex-1 p-4 flex flex-col gap-4">
        {fireBin && (
          <div role="alert" className="p-3 rounded-2xl bg-critical-red text-on-critical-red flex items-center gap-3">
            <Flame className="w-6 h-6 shrink-0" aria-hidden />
            <p className="flex-1 min-w-0 text-sm font-semibold">Incendie : {fireBin.id}<span className="block text-xs font-normal truncate">{fireBin.address}</span></p>
            <Button variant="secondary" onClick={() => onNavigate('fire-alert')}>Voir</Button>
          </div>
        )}

        {!route ? noRoute : (
          <>
            <Card className="p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-on-surface-variant">Tournée du jour · Camion {route.truckCode}</p>
                  <h2 className="font-headline text-xl font-bold">{route.id}</h2>
                </div>
                <StatusBadge meta={ROUTE_STATUS[route.status]} />
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  ['Restants', `${remaining} / ${stops.length}`],
                  ['Distance', formatNumber(route.distanceKm, 1, 'km')],
                  ['Conduite', formatDuration(route.durationMin)],
                ].map(([label, value]) => (
                  <div key={label} className="p-2.5 rounded-xl bg-surface-container-low">
                    <dt className="text-xs text-on-surface-variant">{label}</dt>
                    <dd className="font-headline font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card className="h-56 overflow-hidden"><RouteMap route={route} stops={stops} /></Card>
            {route.status === 'FINISHED' ? (
              <Button size="lg" icon={Flag} onClick={() => onNavigate('summary')}>Voir le bilan</Button>
            ) : (
              <Button size="lg" icon={route.status === 'PLANNED' ? PlayCircle : Navigation} onClick={onStart}>
                {route.status === 'PLANNED' ? 'Démarrer la tournée' : 'Reprendre la tournée'}
              </Button>
            )}
          </>
        )}
        <Button variant="ghost" icon={Wrench} onClick={() => setIssueOpen(true)}>Signaler un problème de camion</Button>
      </main>

      {issueOpen && (
        <FormModal
          title="Problème de camion"
          submitLabel="Envoyer"
          onClose={() => setIssueOpen(false)}
          onSubmit={async () => {
            await onReportIssue(issue);
            setIssue('');
            run(Promise.resolve(), 'Problème transmis à la municipalité.');
          }}
        >
          <Field label="Que se passe-t-il ?">
            <textarea required rows={4} maxLength={1000} className={inputClass} placeholder="Ex : voyant hydraulique allumé" value={issue} onChange={(e) => setIssue(e.target.value)} />
          </Field>
        </FormModal>
      )}
    </>
  );
}

export function RouteMap({ route, stops, selectedId }: { route: CollectionRoute; stops: StopWithBin[]; selectedId?: string }) {
  return (
    <CityMap
      label="Itinéraire de la tournée"
      bins={stops.map((s) => s.bin)}
      path={route.path}
      order={new Map(stops.map((s, i) => [s.binId, i + 1]))}
      collected={new Set(stops.filter((s) => s.collected).map((s) => s.binId))}
      selectedId={selectedId}
    />
  );
}

