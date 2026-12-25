import { useState } from 'react';
import { CheckCircle2, ClipboardList, Clock, Flag, Flame, ListChecks, Navigation, PlayCircle, Route, Wrench } from 'lucide-react';
import { formatDuration, formatNumber } from '@/lib/format';
import type { Bin, CollectionRoute, DriverScreen, User } from '@/types';
import { CityMap } from '@/components/map/CityMap';
import { Button, Card, EmptyState, Field, FormModal, inputClass, PageHeader, StatCard, useRun } from '@/components/ui';
import { BIN_STATUS, ROUTE_STATUS, StatusBadge } from '@/components/ui/status';
import { RouteMap, type StopWithBin } from '@/features/driver/components/shared';

interface DriverHomeProps {
  user: User;
  route: CollectionRoute | null;
  stops: StopWithBin[];
  bins: Bin[];
  fireBin?: Bin;
  onStart: () => Promise<void>;
  onSelectStop: (binId: string) => void;
  onNavigate: (screen: DriverScreen) => void;
  onReportIssue: (message: string) => Promise<void>;
}

const NEXT_STOPS = 5;

export function DriverHome({ user, route, stops, bins, fireBin, onStart, onSelectStop, onNavigate, onReportIssue }: DriverHomeProps) {
  const run = useRun();
  const [issueOpen, setIssueOpen] = useState(false);
  const [issue, setIssue] = useState('');
  const [starting, setStarting] = useState(false);
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const remaining = stops.filter((s) => !s.collected);

  return (
    <>
      {fireBin && (
        <div role="alert" className="p-4 rounded-2xl bg-critical-red text-on-critical-red flex items-center gap-3">
          <Flame className="w-5 h-5 shrink-0" aria-hidden />
          <p className="flex-1 min-w-0 text-sm font-semibold">Incendie : {fireBin.id} ({fireBin.address})</p>
          <Button variant="secondary" onClick={() => onNavigate('fire-alert')}>Voir</Button>
        </div>
      )}

      <PageHeader title={`Bonjour, ${user.name.split(' ')[0]}`} subtitle={today.charAt(0).toUpperCase() + today.slice(1)}>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Button variant="secondary" icon={Wrench} className="flex-1 sm:flex-none" onClick={() => setIssueOpen(true)}>Problème de camion</Button>
          {route && (route.status === 'FINISHED' ? (
            <Button icon={Flag} className="flex-1 sm:flex-none" onClick={() => onNavigate('summary')}>Voir le bilan</Button>
          ) : (
            <Button
              icon={route.status === 'PLANNED' ? PlayCircle : Navigation}
              className="flex-1 sm:flex-none"
              loading={starting}
              onClick={async () => {
                setStarting(true);
                await onStart();
                setStarting(false);
              }}
            >
              {route.status === 'PLANNED' ? 'Démarrer la tournée' : 'Reprendre la tournée'}
            </Button>
          ))}
        </div>
      </PageHeader>

      {route && (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCard label="Bacs restants" value={remaining.length} icon={ListChecks} tone="warning" />
          <StatCard label="Bacs collectés" value={`${stops.length - remaining.length} / ${stops.length}`} icon={CheckCircle2} tone="success" />
          <StatCard label="Distance prévue" value={formatNumber(route.distanceKm, 1, 'km')} icon={Route} tone="info" />
          <StatCard label="Conduite prévue" value={formatDuration(route.durationMin)} icon={Clock} tone="info" />
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="overflow-hidden h-[45vh] min-h-72 lg:h-[calc(100vh-330px)] lg:min-h-[420px] lg:col-span-2">
          {route
            ? <RouteMap route={route} stops={stops} onSelect={onSelectStop} />
            : <CityMap label="Carte des bacs" bins={bins} />}
        </Card>

        <Card className="p-5">
          {!route ? (
            <EmptyState icon={ClipboardList} title="Aucune tournée aujourd’hui" text="Votre prochaine tournée s’affichera ici dès que la municipalité l’enverra." />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-on-surface-variant">Camion {route.truckCode}</p>
                  <h2 className="font-headline text-lg font-bold">{route.id}</h2>
                </div>
                <StatusBadge meta={ROUTE_STATUS[route.status]} />
              </div>
              {remaining.length > 0 && route.status !== 'FINISHED' ? (
                <div>
                  <h3 className="text-xs font-semibold text-on-surface-variant mb-1">Prochains arrêts</h3>
                  <ol className="-mx-2">
                    {remaining.slice(0, NEXT_STOPS).map(({ bin }) => (
                      <li key={bin.id}>
                        <button type="button" onClick={() => onSelectStop(bin.id)} className="w-full p-2 flex items-center gap-3 rounded-xl text-left hover:bg-surface-container-low">
                          <span className="w-8 h-8 rounded-full bg-navy text-on-navy flex items-center justify-center text-xs font-bold shrink-0">
                            {stops.findIndex((s) => s.binId === bin.id) + 1}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block font-mono text-sm font-semibold">{bin.id}</span>
                            <span className="block text-xs text-on-surface-variant truncate">{bin.address}</span>
                          </span>
                          <StatusBadge meta={BIN_STATUS[bin.status]} />
                        </button>
                      </li>
                    ))}
                  </ol>
                  <Button variant="secondary" className="w-full mt-3" icon={ListChecks} onClick={() => onNavigate('list')}>Tous les bacs à collecter</Button>
                </div>
              ) : (
                <p className="text-sm text-on-surface-variant">Tous les arrêts de cette tournée sont traités.</p>
              )}
            </div>
          )}
        </Card>
      </div>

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
