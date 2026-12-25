import { Compass, Navigation } from 'lucide-react';
import type { Bin, CollectionRoute, RouteStop } from '@/types';
import { CityMap } from '@/components/map/CityMap';

/** Arret de la tournee avec l'etat actuel de son bac. */
export type StopWithBin = RouteStop & { bin: Bin };

export const googleMapsUrl = (b: Bin) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}&travelmode=driving`;
const wazeUrl = (b: Bin) => `https://waze.com/ul?ll=${b.lat},${b.lng}&navigate=yes`;

const LINK = 'inline-flex items-center justify-center gap-2 min-h-13 rounded-2xl text-sm font-semibold bg-surface-container-low border border-outline hover:border-smart-accent';

export function DirectionLinks({ bin }: { bin: Bin }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <a href={googleMapsUrl(bin)} target="_blank" rel="noreferrer" className={LINK}>
        <Navigation className="w-5 h-5" aria-hidden /> Google Maps
      </a>
      <a href={wazeUrl(bin)} target="_blank" rel="noreferrer" className={LINK}>
        <Compass className="w-5 h-5" aria-hidden /> Waze
      </a>
    </div>
  );
}

export function RouteMap({ route, stops, selectedId, onSelect }: {
  route: CollectionRoute;
  stops: StopWithBin[];
  selectedId?: string;
  onSelect?: (binId: string) => void;
}) {
  return (
    <CityMap
      label="Itinéraire de la tournée"
      bins={stops.map((s) => s.bin)}
      path={route.path}
      order={new Map(stops.map((s, i) => [s.binId, i + 1]))}
      collected={new Set(stops.filter((s) => s.collected).map((s) => s.binId))}
      selectedId={selectedId}
      onSelect={onSelect}
    />
  );
}
