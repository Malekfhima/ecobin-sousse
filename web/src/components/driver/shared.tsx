import type { Bin, CollectionRoute, RouteStop } from '../../types';

/** Arret de la tournee avec l'etat actuel de son bac. */
export type StopWithBin = RouteStop & { bin: Bin };

export const googleMapsUrl = (b: Bin) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}&travelmode=driving`;
export const wazeUrl = (b: Bin) => `https://waze.com/ul?ll=${b.lat},${b.lng}&navigate=yes`;

export function DriverHeader({ route, title, children }: { route: CollectionRoute; title: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 bg-navy text-on-navy px-4 pb-3 pt-1 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs text-on-navy-muted truncate">Tournée {route.id} · Camion {route.truckCode}</p>
        <h1 className="font-headline text-lg font-semibold truncate">{title}</h1>
      </div>
      {children}
    </header>
  );
}
