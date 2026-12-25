import { CheckCircle2, Flag } from 'lucide-react';
import { distanceKm, formatDistance, formatNumber } from '@/lib/format';
import type { Bin, CollectionRoute, DriverScreen } from '@/types';
import { Button, Card, EmptyState, FillBar, PageHeader } from '@/components/ui';
import { BIN_STATUS, StatusBadge } from '@/components/ui/status';
import { DirectionLinks, RouteMap, type StopWithBin } from '@/features/driver/components/shared';
import { useGeolocation } from '@/hooks/useGeolocation';

interface DriverNavigationProps {
  route: CollectionRoute;
  stops: StopWithBin[];
  /** Arret choisi par le chauffeur ; sinon le prochain. */
  selectedId: string | null;
  collecting: string | null;
  onSelectStop: (binId: string | null) => void;
  onCollect: (bin: Bin) => void;
  onNavigate: (screen: DriverScreen) => void;
}

export function DriverNavigation({ route, stops, selectedId, collecting, onSelectStop, onCollect, onNavigate }: DriverNavigationProps) {
  const position = useGeolocation();
  const next = stops.find((s) => !s.collected);
  const current = stops.find((s) => s.binId === selectedId && !s.collected) ?? next;

  if (!current || route.status === 'FINISHED') {
    return (
      <Card>
        <EmptyState icon={Flag} title="Plus aucun arrêt" text="Tous les arrêts de cette tournée sont traités.">
          <Button onClick={() => onNavigate('summary')}>Voir le bilan</Button>
        </EmptyState>
      </Card>
    );
  }

  const { bin } = current;
  return (
    <>
      <PageHeader title="Navigation" subtitle={`Tournée ${route.id} · Camion ${route.truckCode}`} />
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="overflow-hidden h-[42vh] min-h-72 lg:h-[calc(100vh-190px)] lg:col-span-2">
          <RouteMap route={route} stops={stops} selectedId={bin.id} onSelect={onSelectStop} />
        </Card>
        <Card className="p-5 flex flex-col gap-4">
          <div>
            <p className="text-xs font-semibold text-on-surface-variant">
              Arrêt {stops.indexOf(current) + 1} sur {stops.length}{current === next && ' · prochain'}
            </p>
            <div className="flex items-center justify-between gap-2 mt-1">
              <h2 className="font-mono text-lg font-bold">{bin.id}</h2>
              <StatusBadge meta={BIN_STATUS[bin.status]} />
            </div>
            <p className="text-sm">{bin.address}</p>
          </div>
          <div className="flex items-center gap-3 text-sm font-semibold tabular-nums"><FillBar value={bin.fill} />{bin.fill}&nbsp;%</div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-surface-container-low">
              <dt className="text-xs font-semibold text-on-surface-variant">Distance</dt>
              <dd className="font-semibold tabular-nums mt-1">{position ? formatDistance(distanceKm(position, [bin.lat, bin.lng])) : 'GPS inactif'}</dd>
              {position && <dd className="text-xs text-on-surface-variant">à vol d’oiseau</dd>}
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low">
              <dt className="text-xs font-semibold text-on-surface-variant">Température</dt>
              <dd className="font-semibold tabular-nums mt-1">{formatNumber(bin.temp, 1, '°C')}</dd>
            </div>
          </dl>
          <DirectionLinks bin={bin} />
          <Button size="lg" icon={CheckCircle2} loading={collecting !== null} onClick={() => onCollect(bin)}>Marquer collecté</Button>
          {current !== next && <Button variant="ghost" onClick={() => onSelectStop(null)}>Revenir au prochain arrêt</Button>}
        </Card>
      </div>
    </>
  );
}
