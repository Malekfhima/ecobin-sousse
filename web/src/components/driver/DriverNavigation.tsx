import { useEffect, useState } from 'react';
import { CheckCircle2, Compass, Flag, Navigation } from 'lucide-react';
import { distanceKm, formatDistance } from '../../lib/format';
import type { Bin, CollectionRoute, DriverScreen, LatLng } from '../../types';
import { Badge, Button, EmptyState } from '../ui';
import { BIN_STATUS, StatusBadge } from '../ui/status';
import { RouteMap } from './DriverHome';
import { DriverHeader, googleMapsUrl, wazeUrl, type StopWithBin } from './shared';

/** Position GPS du chauffeur, ou null si elle est refusee ou indisponible. */
function useGeolocation(): LatLng | null {
  const [position, setPosition] = useState<LatLng | null>(null);
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => setPosition([p.coords.latitude, p.coords.longitude]),
      () => setPosition(null),
      { enableHighAccuracy: true, maximumAge: 10_000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);
  return position;
}

interface DriverNavigationProps {
  route: CollectionRoute;
  stops: StopWithBin[];
  collecting: string | null;
  onCollect: (bin: Bin) => void;
  onNavigate: (screen: DriverScreen) => void;
}

const LINK = 'inline-flex items-center justify-center gap-2 min-h-13 rounded-2xl text-sm font-semibold';

export function DriverNavigation({ route, stops, collecting, onCollect, onNavigate }: DriverNavigationProps) {
  const position = useGeolocation();
  const index = stops.findIndex((s) => !s.collected);
  const next = stops[index];

  if (!next || route.status === 'FINISHED') {
    return (
      <>
        <DriverHeader route={route} title="Tournée terminée" />
        <main className="flex-1 flex items-center justify-center">
          <EmptyState icon={Flag} title="Plus aucun arrêt" text="Tous les arrêts de cette tournée sont traités.">
            <Button onClick={() => onNavigate('summary')}>Voir le bilan</Button>
          </EmptyState>
        </main>
      </>
    );
  }

  const { bin } = next;
  return (
    <>
      <DriverHeader route={route} title={`Arrêt ${index + 1} : ${bin.address}`}>
        {position && <Badge tone="info">{formatDistance(distanceKm(position, [bin.lat, bin.lng]))}</Badge>}
      </DriverHeader>
      <main className="flex-1 flex flex-col">
        <div className="flex-1 min-h-80 relative">
          <div className="absolute inset-0"><RouteMap route={route} stops={stops} selectedId={bin.id} /></div>
        </div>
        <section aria-label="Prochain bac" className="bg-surface-container border-t border-outline-variant p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-sm font-semibold">{bin.id} · {bin.fill} %</p>
            <StatusBadge meta={BIN_STATUS[bin.status]} />
          </div>
          {position && <p className="text-xs text-on-surface-variant">Distance affichée à vol d’oiseau.</p>}
          <div className="grid grid-cols-2 gap-2">
            <a href={googleMapsUrl(bin)} target="_blank" rel="noreferrer" className={`${LINK} bg-surface-container-low border border-outline`}>
              <Navigation className="w-5 h-5" aria-hidden /> Google Maps
            </a>
            <a href={wazeUrl(bin)} target="_blank" rel="noreferrer" className={`${LINK} bg-surface-container-low border border-outline`}>
              <Compass className="w-5 h-5" aria-hidden /> Waze
            </a>
          </div>
          <Button size="lg" icon={CheckCircle2} loading={collecting !== null} onClick={() => onCollect(bin)}>Marquer collecté</Button>
        </section>
      </main>
    </>
  );
}
